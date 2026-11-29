import { api } from '@/api/client';
import { unregisterPush } from '@/native/push';
import { queryClient } from './queryClient';
import { useSession, type TokenResponse } from './session';

/** Sign out: stop pushes to this phone first (needs the session), then forget everything. */
export async function signOutEverywhere(): Promise<void> {
  await unregisterPush();
  await useSession.getState().signOut();
  queryClient.clear();
}

/** Files the deletion request (login is switched off server-side at once), then signs out locally. */
export async function deleteAccount(reason?: string): Promise<void> {
  await unregisterPush();
  await api('delete-account/', { method: 'POST', body: { reason: reason ?? '' } });
  await useSession.getState().signOut();
  queryClient.clear();
}

/**
 * Swap to the twin account on the same phone (doctor ↔ patient) without an
 * OTP. The push token re-binds itself when the user id changes (_layout).
 */
export async function switchAccount(): Promise<void> {
  const { user, signIn } = useSession.getState();
  if (!user) return;
  const t = await api<TokenResponse>('switch-account/', { method: 'POST' });
  queryClient.clear();
  await signIn(t, user.phone);
}
