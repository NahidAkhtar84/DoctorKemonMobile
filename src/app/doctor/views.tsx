import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';

import { viewsDashboard } from '@/api/doctor';
import { queueContext } from '@/api/scheduling';
import { addDays } from '@/components/DayStepper';
import { Screen } from '@/components/Screen';
import { dx } from '@/i18n/doctorApp';
import { usePalette } from '@/theme';
import { Card, Choice, Groove, SectionHead, Text } from '@/ui';

const t = dx.views;
type R = 'd7' | 'd30' | 'd90';

/** Who looked at the public profile: totals, a daily line of bars, devices, places, searches. */
export default function DoctorViews() {
  const p = usePalette();
  const ctx = useQuery({ queryKey: ['queue-context'], queryFn: queueContext });
  const [range, setRange] = useState<R>('d30');
  const today = ctx.data?.today;
  const start = today ? addDays(today, -(Number(range.slice(1)) - 1)) : '';
  const q = useQuery({ queryKey: ['views', start, today], queryFn: () => viewsDashboard(start, today!), enabled: !!today });
  const d = q.data;
  const max = Math.max(1, ...(d?.by_date ?? []).map((x) => x.count));

  const list = (title: string, rows: { label: string; count: number }[]) =>
    rows.length ? (
      <>
        <SectionHead title={title} />
        <Card>
          {rows.slice(0, 8).map((r, i) => (
            <View key={r.label + i}>
              {i ? <Groove inset={16} /> : null}
              <View style={{ flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 11 }}>
                <Text size={15} style={{ flex: 1 }} numberOfLines={1}>
                  {r.label}
                </Text>
                <Text size={15} weight="semibold">
                  {String(r.count)}
                </Text>
              </View>
            </View>
          ))}
        </Card>
      </>
    ) : null;

  return (
    <Screen title={t.title} onRefresh={() => void q.refetch()} refreshing={q.isRefetching}>
      <View style={{ paddingHorizontal: 16, paddingTop: 4 }}>
        <Choice<R> options={(Object.keys(t.range) as R[]).map((v) => ({ value: v, label: t.range[v] }))} value={range} onChange={(v) => v && setRange(v)} />
      </View>
      {!d ? (
        <ActivityIndicator color={p.tint} style={{ marginTop: 30 }} />
      ) : (
        <>
          <Card style={{ marginTop: 14 }}>
            <View style={{ flexDirection: 'row' }}>
              {[
                [d.total_views, t.total],
                [d.unique_viewers, t.unique],
                [d.total_views_all_time, t.allTime],
              ].map(([v, l], i) => (
                <View key={String(l)} style={{ flex: 1, alignItems: 'center', paddingVertical: 14, borderLeftWidth: i ? 1 : 0, borderLeftColor: p.sep }}>
                  <Text display size={21}>
                    {String(v)}
                  </Text>
                  <Text size={12} tone="label2">
                    {String(l)}
                  </Text>
                </View>
              ))}
            </View>
          </Card>
          {d.by_date.length ? (
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 2, height: 96, paddingHorizontal: 20, marginTop: 16 }}>
              {d.by_date.map((x) => (
                <View key={x.date} style={{ flex: 1, height: Math.max(2, (x.count / max) * 88), borderRadius: 2, backgroundColor: p.tint, opacity: 0.85 }} />
              ))}
            </View>
          ) : null}
          {list(t.devices, d.by_device.map((x) => ({ label: x.device || '—', count: x.count })))}
          {list(t.places, d.by_location.map((x) => ({ label: [x.city, x.district, x.division].filter(Boolean).join(', ') || x.country || '—', count: x.count })))}
          {list(t.queries, (d.top_queries ?? []).map((x) => ({ label: x.query, count: x.count })))}
        </>
      )}
    </Screen>
  );
}
