import { Alert, Pressable, View } from 'react-native';

import type { QueueChamber } from '@/api/scheduling';
import { dayLabel } from '@/i18n/format';
import { useLang, usePalette } from '@/theme';
import { Icon } from './Icon';
import { Text } from './Text';

/** "📍 Chamber · Sun 29 Nov ⌄" under a queue title; taps to switch chamber when there is more than one. */
export function QueueHeaderSub({ chamber, chambers, date, onPick, pickTitle }: { chamber: QueueChamber | null; chambers: QueueChamber[]; date: string | null; onPick: (id: string) => void; pickTitle: string }) {
  const p = usePalette();
  const lang = useLang();
  const many = chambers.length > 1;
  const body = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      <Icon name="pin" size={14} color={p.label2} />
      <Text size={14} tone="label2" numberOfLines={1} style={{ flexShrink: 1 }}>
        {[chamber?.chamber_name, date ? dayLabel(date, lang) : null].filter(Boolean).join(' · ')}
      </Text>
      {many ? <Icon name="cd" size={14} color={p.label2} /> : null}
    </View>
  );
  if (!many) return body;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={pickTitle}
      hitSlop={8}
      onPress={() =>
        Alert.alert(pickTitle, undefined, [
          ...chambers.map((c) => ({ text: c.chamber_name, onPress: () => onPick(c.id) })),
          { text: lang === 'bn' ? 'বন্ধ করুন' : 'Cancel', style: 'cancel' as const },
        ])
      }
    >
      {body}
    </Pressable>
  );
}
