import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { usePalette } from '@/theme';
import { Text } from './Text';

/** A list row: leading tile, title + meta, trailing chip. Pressed rows sink into a well. */
export function Row({ leading, title, meta, trailing, onPress, accessibilityLabel }: { leading?: ReactNode; title: string; meta?: string; trailing?: ReactNode; onPress?: () => void; accessibilityLabel?: string }) {
  const p = usePalette();
  const content = (pressed: boolean) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 11, minHeight: 62, boxShadow: pressed ? p.shadow.well : undefined }}>
      {leading}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text size={16} weight="semibold" numberOfLines={1}>
          {title}
        </Text>
        {meta ? (
          <Text size={13.5} tone="label2" numberOfLines={1}>
            {meta}
          </Text>
        ) : null}
      </View>
      {trailing}
    </View>
  );
  if (!onPress) return <View accessible accessibilityLabel={accessibilityLabel}>{content(false)}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? title} onPress={onPress}>
      {({ pressed }) => content(pressed)}
    </Pressable>
  );
}

export function Empty({ children }: { children: string }) {
  return (
    <Text size={14.5} tone="label2" style={{ padding: 18 }}>
      {children}
    </Text>
  );
}
