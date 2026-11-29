import { Redirect } from 'expo-router';

import { useSession } from '@/state/session';

/** Opens the signed-in role's home, or the login screen. */
export default function Index() {
  const kind = useSession((s) => s.user?.kind);
  if (kind === 'doctor') return <Redirect href="/doctor" />;
  if (kind === 'assistant') return <Redirect href="/assistant" />;
  if (kind === 'patient') return <Redirect href="/patient" />;
  return <Redirect href="/login" />;
}
