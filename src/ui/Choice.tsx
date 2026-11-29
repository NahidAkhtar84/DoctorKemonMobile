import { Pressable, View } from 'react-native';

import { usePalette } from '@/theme';
import { Text } from './Text';

export type ChoiceOption<T> = { value: T; label: string };

/**
 * A row of physical radio keys. The picked one sinks into a tinted well;
 * tapping it again clears the answer when `clearable`.
 */
export function Choice<T extends string | number | boolean>({
  options,
  value,
  onChange,
  clearable,
  label,
}: {
  options: ChoiceOption<T>[];
  value: T | null | undefined;
  onChange: (v: T | null) => void;
  clearable?: boolean;
  label?: string;
}) {
  const p = usePalette();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
      {options.map((o) => {
        const on = value === o.value;
        return (
          <Pressable
            key={String(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(on && clearable ? null : o.value)}
            style={({ pressed }) => ({
              flexGrow: 1,
              minWidth: 84,
              minHeight: 48,
              paddingHorizontal: 12,
              borderRadius: 14,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: on ? p.tintSoft : p.surface,
              boxShadow: on || pressed ? `${p.shadow.well}${on ? `, inset 0 0 0 1.5px ${p.tint}` : ''}` : p.shadow.liftSm,
            })}
          >
            <Text size={15} weight={on ? 'semibold' : 'medium'} color={on ? p.onTintSoft : p.label} align="center">
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
