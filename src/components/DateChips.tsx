import { Pressable, ScrollView } from 'react-native';

import { dateChipBn } from '@/i18n/format';
import { usePalette } from '@/theme';
import { Text } from '@/ui';

/** Horizontal strip of bookable days: weekday / day number / month-or-relative. */
export function DateChips({ dates, value, onChange }: { dates: string[]; value: string; onChange: (d: string) => void }) {
  const p = usePalette();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4, paddingHorizontal: 2 }}>
      {dates.map((d) => {
        const on = d === value;
        const c = dateChipBn(d);
        return (
          <Pressable
            key={d}
            accessibilityRole="radio"
            accessibilityLabel={`${c.top} ${c.mid} ${c.bottom}`}
            accessibilityState={{ selected: on }}
            onPress={() => onChange(d)}
            style={{
              width: 70,
              paddingVertical: 8,
              borderRadius: 14,
              alignItems: 'center',
              backgroundColor: on ? p.tintSoft : p.surface,
              boxShadow: on ? `${p.shadow.well}, inset 0 0 0 1.5px ${p.tint}` : p.shadow.liftSm,
            }}
          >
            <Text size={12.5} tone={on ? 'onTintSoft' : 'label2'}>
              {c.top}
            </Text>
            <Text display size={22} color={on ? p.onTintSoft : p.label}>
              {c.mid}
            </Text>
            <Text size={11.5} tone={on ? 'onTintSoft' : 'label3'}>
              {c.bottom}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
