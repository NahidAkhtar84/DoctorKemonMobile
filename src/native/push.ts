import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';

import { api } from '@/api/client';
import { deleteItem, getItem, setItem } from '@/state/secure';

/**
 * Push notifications. The server sends them through Expo's push service
 * (apps/notifications/push.py): "your turn", "3 ahead", and the app copy of
 * each patient SMS. Every message carries `data.url`, an app route opened on tap.
 *
 * Remote push needs a development or store build (not Expo Go) and an EAS
 * project id in app.json (`extra.eas.projectId`, set by `eas init`). Without
 * one, registration is skipped quietly and the app still works.
 */

const K_TOKEN = 'dk.pushToken';
export const SERIAL_CHANNEL = 'serial';

const native = Platform.OS === 'ios' || Platform.OS === 'android';

if (native) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function ensureChannels() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('default', {
    name: 'সাধারণ',
    importance: AndroidImportance.DEFAULT,
  });
  await Notifications.setNotificationChannelAsync('queue', {
    name: 'সিরিয়াল ডাকা হলে',
    description: 'আপনার পালা এলে বা আগে ৩ জন বাকি থাকলে',
    importance: AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 150, 250],
  });
  await Notifications.setNotificationChannelAsync(SERIAL_CHANNEL, {
    name: 'আমার সিরিয়াল',
    description: 'লক স্ক্রিনে সিরিয়াল আর এখন কে চলছে',
    importance: AndroidImportance.LOW,
  });
}

function projectId(): string | undefined {
  const extra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined;
  return extra?.eas?.projectId ?? Constants.easConfig?.projectId ?? undefined;
}

/** Asks permission (once), gets the Expo token and registers it for the signed-in account. */
export async function registerForPush(): Promise<void> {
  if (!native || !Device.isDevice) return;
  try {
    await ensureChannels();
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== 'granted') return;
    const pid = projectId();
    if (!pid) return;
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId: pid });
    await api('notifications/push-devices/', { method: 'POST', body: { token, platform: Platform.OS } });
    await setItem(K_TOKEN, token);
  } catch {
    // Push is an extra; never block the app on it.
  }
}

/** Stops pushes to this phone for the account that is signing out. Call while still signed in. */
export async function unregisterPush(): Promise<void> {
  const token = await getItem(K_TOKEN);
  if (!token) return;
  try {
    await api('notifications/push-devices/', { method: 'DELETE', body: { token } });
  } catch {
    // Offline sign-out: the server switches the token off on its next failed send.
  }
  await deleteItem(K_TOKEN);
}

/** The app route a tapped notification should open, if it carries one. */
export function routeOf(response: Notifications.NotificationResponse | null | undefined): string | null {
  const url = response?.notification.request.content.data?.url;
  return typeof url === 'string' && url.startsWith('/') ? url : null;
}

/**
 * The notification the app was opened from. Web has no notification
 * responses (the native call throws there), so it is a constant no-op hook.
 */
export const useLastNotificationResponse: () => Notifications.NotificationResponse | null | undefined =
  Platform.OS === 'web' ? () => undefined : Notifications.useLastNotificationResponse;
