import { View } from 'react-native';

import type { DayMetrics } from '@/api/scheduling';
import { useDesk } from '@/i18n/desk';
import { num, taka } from '@/i18n/format';
import { useLang, usePalette } from '@/theme';
import { Card, Text } from '@/ui';

/** The day at a glance from the server's day-metrics: four numbers and a line of detail. */
export function MetricsStrip({ m }: { m: DayMetrics | undefined }) {
  const p = usePalette();
  const t = useDesk();
  const lang = useLang();
  const v = (x: number | undefined) => num(x ?? 0, lang);
  const collected = m?.collected ?? 0;
  const cells: [string, string][] = [
    [v(m?.bookings), t.m.booked],
    [v(m?.waiting), t.m.waiting],
    [v(m?.consulted), t.m.consulted],
    [collected >= 10000 ? `৳${num((collected / 1000).toFixed(1), lang)}k` : taka(collected, lang), t.m.collected],
  ];
  const detail = [
    `${v(m?.new_count)} ${t.m.fresh}`,
    `${v(m?.returning_count)} ${t.m.returning}`,
    `${v(m?.not_arrived)} ${t.m.notArrived.toLowerCase()}`,
    m?.cancelled ? `${v(m.cancelled)} ${t.m.cancelled}` : null,
  ].filter(Boolean);
  return (
    <Card flat>
      <View style={{ flexDirection: 'row' }}>
        {cells.map(([value, label], i) => (
          <View key={label} style={{ flex: 1, alignItems: 'center', paddingTop: 12, paddingBottom: 8, borderLeftWidth: i ? 1 : 0, borderLeftColor: p.sep }}>
            <Text display size={20}>
              {value}
            </Text>
            <Text size={12} tone="label2" numberOfLines={1}>
              {label}
            </Text>
          </View>
        ))}
      </View>
      <View style={{ borderTopWidth: 1, borderTopColor: p.sep, paddingVertical: 7, paddingHorizontal: 12 }}>
        <Text size={12.5} tone="label2" align="center" numberOfLines={1}>
          {detail.join(' · ')}
        </Text>
      </View>
    </Card>
  );
}
