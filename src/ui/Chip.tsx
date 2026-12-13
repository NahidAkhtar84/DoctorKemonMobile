import { Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { usePalette } from '@/theme';
import { Icon } from './Icon';
import type { IconName } from './icons';
import { Text } from './Text';

export type ChipTone = 'ok' | 'warn' | 'tint' | 'danger' | 'plain';

/**
 * An enamel status chip. States a fact in full ("ফি দিয়েছেন", "Fee due").
 * Only `ok` is green (One Green Rule: emerald means confirmed).
 */
export function Chip({ label, tone = 'plain', check, icon, onPress, hint }: { label: string; tone?: ChipTone; check?: boolean; icon?: IconName; onPress?: () => void; hint?: string }) {
  const p = usePalette();
  if (!label) return null;
  const enamel = tone === 'ok' ? p.enamel.ok : tone === 'warn' ? p.enamel.warn : tone === 'danger' ? p.enamel.danger : tone === 'tint' ? p.enamel.sky : p.raised2;
  const fg = tone === 'ok' ? p.ok : tone === 'warn' ? p.warn : tone === 'danger' ? p.danger : tone === 'tint' ? p.onTintSoft : p.label2;
  const body = (pressed: boolean) => (
    <View style={{ minHeight: 32, borderRadius: 999, boxShadow: pressed ? p.shadow.well : p.shadow.liftSm, transform: [{ scale: pressed ? 0.95 : 1 }] }}>
      <LinearGradient colors={enamel} style={[StyleSheet.absoluteFill, { borderRadius: 999, boxShadow: p.hl }]} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 11, minHeight: 32 }}>
        {check ? <Icon name="check" size={13} color={fg} strokeWidth={2.6} /> : null}
        <Text size={12.5} weight="semibold" color={fg} numberOfLines={1}>
          {label}
        </Text>
        {icon ? <Icon name={icon} size={13} color={fg} strokeWidth={2.4} /> : null}
      </View>
    </View>
  );
  if (!onPress) return body(false);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={hint} onPress={onPress} hitSlop={8}>
      {({ pressed }) => body(pressed)}
    </Pressable>
  );
}

/** Serial number tile at the start of a queue row. */
export function SerialBadge({ value, state = 'booked' }: { value: string; state?: 'booked' | 'arrived' | 'done' }) {
  const p = usePalette();
  const bg = state === 'arrived' ? p.tintSoft : state === 'done' ? 'transparent' : p.surface2;
  const fg = state === 'arrived' ? p.onTintSoft : state === 'done' ? p.label3 : p.label;
  return (
    <View
      style={{
        width: 40,
        height: 40,
        borderRadius: 11,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: state === 'done' ? `inset 0 0 0 1.5px ${p.sep}` : p.shadow.well,
      }}
    >
      <Text display size={16} color={fg}>
        {value}
      </Text>
    </View>
  );
}
