import { Pressable, View } from 'react-native';

import { dayLabel, parseDay } from '@/i18n/format';
import { useDesk } from '@/i18n/desk';
import { useLang, usePalette } from '@/theme';
import { ask, Icon, Text } from '@/ui';

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

export function addDays(iso: string, n: number): string {
  const d = parseDay(iso);
  d.setDate(d.getDate() + n);
  const p = (x: number) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function sitsOn(visitingDays: string[] | undefined, iso: string): boolean {
  if (!visitingDays?.length) return true;
  const wd = WEEKDAYS[parseDay(iso).getDay()];
  return visitingDays.some((d) => d.toLowerCase().startsWith(wd.slice(0, 3)));
}

/**
 * ‹ Sun 13 Dec ›  — steps a day at a time; the date opens a short list of the
 * chamber's next sitting days (and the last few) to jump to. Days the
 * chamber doesn't sit are still reachable, marked "closed".
 */
export function DayStepper({
  date,
  today,
  onChange,
  visitingDays,
  pastDays,
  futureDays = 60,
}: {
  date: string;
  today: string;
  onChange: (iso: string) => void;
  visitingDays?: string[];
  /** How far back the day can go (assistant: 1, doctor: 365). */
  pastDays: number;
  futureDays?: number;
}) {
  const p = usePalette();
  const t = useDesk();
  const lang = useLang();
  const min = addDays(today, -pastDays);
  const max = addDays(today, futureDays);
  const rel = date === today ? t.today : date === addDays(today, -1) ? t.yesterday : date === addDays(today, 1) ? t.tomorrow : null;
  const closed = !sitsOn(visitingDays, date);

  function jump() {
    // The next 8 sitting days from today, plus today and the last 3 days.
    const ahead: string[] = [];
    for (let i = 1; i <= futureDays && ahead.length < 8; i++) {
      const d = addDays(today, i);
      if (sitsOn(visitingDays, d)) ahead.push(d);
    }
    const back = [1, 2, 3].map((i) => addDays(today, -i)).filter((d) => d >= min);
    const days = [...back.reverse(), today, ...ahead];
    ask(
      t.pickDay,
      undefined,
      [
        ...days.map((d) => {
          const r = d === today ? t.today : d === addDays(today, -1) ? t.yesterday : d === addDays(today, 1) ? t.tomorrow : null;
          const label = [dayLabel(d, lang), r].filter(Boolean).join(' · ') + (sitsOn(visitingDays, d) ? '' : ` (${t.closedThatDay})`);
          return { label: d === date ? `${label}  ✓` : label, onPress: () => onChange(d) };
        }),
        { label: t.cancel, style: 'cancel' as const },
      ],
    );
  }

  const arrow = (dir: -1 | 1) => {
    const target = addDays(date, dir);
    const disabled = dir < 0 ? target < min : target > max;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={dir < 0 ? 'Previous day' : 'Next day'}
        disabled={disabled}
        onPress={() => onChange(target)}
        hitSlop={6}
        style={({ pressed }) => ({
          width: 44,
          height: 44,
          borderRadius: 22,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: p.surface,
          boxShadow: pressed ? p.shadow.well : p.shadow.liftSm,
          opacity: disabled ? 0.35 : 1,
        })}
      >
        <Icon name={dir < 0 ? 'cl' : 'cr'} size={18} color={p.label} />
      </Pressable>
    );
  };

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 16, marginTop: 6, marginBottom: 14 }}>
      {arrow(-1)}
      <Pressable
        accessibilityRole="button"
        accessibilityHint={t.pickDay}
        onPress={jump}
        style={({ pressed }) => ({
          flex: 1,
          height: 44,
          borderRadius: 22,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: 6,
          backgroundColor: p.surface,
          boxShadow: p.shadow.well,
          opacity: pressed ? 0.8 : 1,
        })}
      >
        <Icon name="today" size={15} color={p.label2} />
        <Text size={14.5} weight="semibold" numberOfLines={1}>
          {dayLabel(date, lang)}
        </Text>
        {rel ? (
          <Text size={13} tone="tint" weight="semibold">
            {rel}
          </Text>
        ) : null}
        {closed ? (
          <Text size={12.5} tone="label3">
            {`(${t.closedThatDay})`}
          </Text>
        ) : null}
      </Pressable>
      {arrow(1)}
    </View>
  );
}
