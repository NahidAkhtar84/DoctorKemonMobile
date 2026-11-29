import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';

import { usePalette } from '@/theme';
import { Icon } from './Icon';
import type { IconName } from './icons';
import { Text } from './Text';

type Props = {
  label: string;
  /** Short detail after the label, or a second line on the big "next" key. */
  sub?: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
  variant?: 'key' | 'tonal' | 'plain';
  /** Tall key with label + sub stacked and a round arrow well on the right. */
  big?: boolean;
  trailing?: IconName;
  /** Tighter side padding, for keys sharing a row. */
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
};

/**
 * A physical key: domed sky gradient, light top edge, dark bottom lip, and a
 * lift shadow that collapses into a well when pressed.
 */
export function Key({ label, sub, onPress, disabled, busy, variant = 'key', big, trailing, compact, style, accessibilityHint }: Props) {
  const p = usePalette();
  const r = big ? 20 : 999;
  const h = big ? 64 : 52;
  const fg = variant === 'key' ? p.onTint : variant === 'tonal' ? p.onTintSoft : p.label;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={sub ? `${label}, ${sub}` : label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled, busy: !!busy }}
      disabled={disabled || busy}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        onPress();
      }}
      style={({ pressed }) => [
        {
          height: h,
          borderRadius: r,
          opacity: disabled ? 0.45 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
          boxShadow: pressed ? p.shadow.well : variant === 'key' ? p.shadow.keyLift : p.shadow.liftSm,
        },
        style,
      ]}
    >
      {({ pressed }) => (
        <>
          <LinearGradient
            colors={
              variant === 'key'
                ? p.keyStops
                : variant === 'tonal'
                  ? ([...p.enamel.sky, p.enamel.sky[1]] as const)
                  : ([...p.raised2, p.raised2[1]] as const)
            }
            locations={[0, 0.55, 1]}
            style={[StyleSheet.absoluteFill, { borderRadius: r, boxShadow: pressed ? undefined : p.shadow.keyEdge, opacity: pressed ? 0.92 : 1 }]}
          />
          <View
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: big ? 'space-between' : 'center',
              paddingLeft: big ? 20 : compact ? 8 : 22,
              paddingRight: big ? 10 : compact ? 8 : 22,
              gap: compact ? 5 : 8,
            }}
          >
            {busy ? (
              <ActivityIndicator color={fg} />
            ) : big ? (
              <>
                <View style={{ flexShrink: 1 }}>
                  <Text size={17} weight="semibold" color={fg} numberOfLines={1}>
                    {label}
                  </Text>
                  {sub ? (
                    <Text size={12.5} weight="medium" color={fg} style={{ opacity: 0.85 }} numberOfLines={1}>
                      {sub}
                    </Text>
                  ) : null}
                </View>
                {trailing ? (
                  <View
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      backgroundColor: 'rgba(0,0,0,0.12)',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.25)',
                    }}
                  >
                    <Icon name={trailing} color={fg} />
                  </View>
                ) : null}
              </>
            ) : (
              <>
                <Text size={15.5} weight="medium" color={fg} numberOfLines={1}>
                  {label}
                  {sub ? <Text size={15.5} weight="regular" color={fg}>{` · ${sub}`}</Text> : null}
                </Text>
                {trailing ? <Icon name={trailing} size={18} color={fg} /> : null}
              </>
            )}
          </View>
        </>
      )}
    </Pressable>
  );
}

/** Small text key, e.g. "পরের জনকে ডাকুন" inside the assistant banner. */
export function SmallKey({ label, onPress, disabled, trailing }: { label: string; onPress: () => void; disabled?: boolean; trailing?: IconName }) {
  return <Key label={label} onPress={onPress} disabled={disabled} trailing={trailing} style={{ height: 44, alignSelf: 'center' }} />;
}
