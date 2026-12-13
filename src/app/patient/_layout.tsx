import { Stack } from 'expo-router';

import { usePalette } from '@/theme';

/** The role's stack: its tab group, with detail screens pushed over the tabs. */
export default function RoleStack() {
  const p = usePalette();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: p.bg } }} />;
}
