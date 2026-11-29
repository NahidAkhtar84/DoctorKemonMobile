import { useEffect, useState } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';

import { usePalette } from '@/theme';
import { Text } from './Text';

type Snack = { id: number; message: string; actionLabel?: string; onAction?: () => void };

export const useSnack = create<{ snack: Snack | null; show: (s: Omit<Snack, 'id'>) => void; hide: () => void }>((set) => ({
  snack: null,
  show: (s) => set({ snack: { ...s, id: Date.now() } }),
  hide: () => set({ snack: null }),
}));

/** Confirmation bar: "<who> <what happened> · আনডু". Sits above the bottom action bar. */
export function SnackbarHost({ bottom = 0 }: { bottom?: number }) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const { snack, hide } = useSnack();
  const [y] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!snack) return;
    y.setValue(0);
    Animated.timing(y, { toValue: 1, duration: 220, useNativeDriver: true }).start();
    const t = setTimeout(hide, 5000);
    return () => clearTimeout(t);
  }, [snack, hide, y]);

  if (!snack) return null;
  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      style={{
        position: 'absolute',
        left: 12,
        right: 12,
        bottom: bottom + insets.bottom + 12,
        opacity: y,
        transform: [{ translateY: y.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
      }}
    >
      <View
        style={{
          minHeight: 52,
          borderRadius: 14,
          backgroundColor: p.dark ? '#e6edf5' : '#1e2633',
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: 16,
          paddingRight: 6,
          boxShadow: p.shadow.float,
        }}
      >
        <Text size={14.5} color={p.dark ? '#111827' : '#f1f5f9'} style={{ flex: 1, paddingVertical: 10 }}>
          {snack.message}
        </Text>
        {snack.actionLabel ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              snack.onAction?.();
              hide();
            }}
            style={{ paddingHorizontal: 12, height: 44, justifyContent: 'center' }}
          >
            <Text size={14.5} weight="semibold" color={p.dark ? '#0277be' : '#7dd3fc'}>
              {snack.actionLabel}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </Animated.View>
  );
}
