import type { ReactNode } from 'react';
import { RefreshControl, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';

import { usePalette } from '@/theme';
import { BackHeader, Desk } from '@/ui';

/** A pushed screen: back header over a scroll body with pull-to-refresh. */
export function Screen({ title, backLabel = 'Back', children, onRefresh, refreshing = false, actions }: { title: string; backLabel?: string; children: ReactNode; onRefresh?: () => void; refreshing?: boolean; actions?: ReactNode }) {
  const p = usePalette();
  const router = useRouter();
  return (
    <Desk>
      <BackHeader title={title} backLabel={backLabel} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} actions={actions} />
      <ScrollView
        contentContainerStyle={{ paddingBottom: 32 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={p.tint} /> : undefined}
      >
        {children}
      </ScrollView>
    </Desk>
  );
}
