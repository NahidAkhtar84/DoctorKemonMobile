import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

import { SERIAL_CHANNEL } from './push';

/**
 * The serial kept on the lock screen (Android): an ongoing notification that
 * can't be swiped away, updated in place while the ticket is open, cleared
 * when the visit ends. iOS would need a Live Activity (native widget
 * extension), which this build does not include, so this is Android-only.
 */
export const lockScreenSupported = Platform.OS === 'android';

const idFor = (appointmentId: string) => `serial-${appointmentId}`;

export async function showSerialOnLockScreen(appointmentId: string, title: string, body: string): Promise<boolean> {
  if (!lockScreenSupported) return false;
  const { status } = await Notifications.getPermissionsAsync();
  const granted = status === 'granted' || (await Notifications.requestPermissionsAsync()).status === 'granted';
  if (!granted) return false;
  await Notifications.scheduleNotificationAsync({
    // Same identifier ⇒ Android replaces the notification instead of stacking a new one.
    identifier: idFor(appointmentId),
    content: {
      title,
      body,
      sticky: true,
      autoDismiss: false,
      priority: Notifications.AndroidNotificationPriority.LOW,
      data: { url: `/patient/ticket/${appointmentId}` },
    },
    trigger: { channelId: SERIAL_CHANNEL },
  });
  return true;
}

export async function clearSerialFromLockScreen(appointmentId: string): Promise<void> {
  if (!lockScreenSupported) return;
  await Notifications.dismissNotificationAsync(idFor(appointmentId)).catch(() => {});
}

export async function isSerialOnLockScreen(appointmentId: string): Promise<boolean> {
  if (!lockScreenSupported) return false;
  const shown = await Notifications.getPresentedNotificationsAsync().catch(() => []);
  return shown.some((n) => n.request.identifier === idFor(appointmentId));
}
