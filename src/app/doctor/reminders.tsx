import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { holdout, reminders, type ReminderTab } from '@/api/doctor';
import { Screen } from '@/components/Screen';
import { dx } from '@/i18n/doctorApp';
import { dayLabel } from '@/i18n/format';
import { usePalette } from '@/theme';
import { Card, Chip, Choice, Empty, Groove, SectionHead, SmallKey, Text } from '@/ui';

const t = dx.reminders;
const pct = (v: number | null) => (v == null ? '—' : `${Math.round(v)}%`);

/** Every reminder SMS sent or scheduled for the doctor's patients, plus the reminded-vs-not comparison. */
export default function DoctorReminders() {
  const p = usePalette();
  const [tab, setTab] = useState<ReminderTab>('all');
  const h = useQuery({ queryKey: ['holdout'], queryFn: holdout });
  const q = useInfiniteQuery({
    queryKey: ['reminders', tab],
    queryFn: ({ pageParam }) => reminders(tab, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last, all) => (all.flatMap((x) => x.results).length < last.count ? all.length + 1 : undefined),
  });
  const rows = q.data?.pages.flatMap((x) => x.results) ?? [];

  return (
    <Screen title={t.title} onRefresh={() => void q.refetch()} refreshing={q.isRefetching}>
      {h.data ? (
        <Card style={{ marginTop: 4 }}>
          <View style={{ padding: 16, gap: 12 }}>
            <Text size={15} weight="semibold">
              {t.proof}
            </Text>
            {h.data.comparable ? (
              <View style={{ flexDirection: 'row', gap: 12 }}>
                {[
                  [t.reminded, h.data.reminded.unique_return_rate ?? h.data.reminded.return_rate],
                  [t.withheld, h.data.withheld.unique_return_rate ?? h.data.withheld.return_rate],
                ].map(([label, rate], i) => (
                  <View key={String(label)} style={{ flex: 1, padding: 12, borderRadius: 14, backgroundColor: i ? p.surface2 : p.tintSoft, boxShadow: p.shadow.well }}>
                    <Text display size={24} color={i ? p.label : p.onTintSoft}>
                      {pct(rate as number | null)}
                    </Text>
                    <Text size={13} tone="label2">{`${label} · ${t.returnRate}`}</Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text size={14} tone="label2">
                {t.notYet}
              </Text>
            )}
          </View>
        </Card>
      ) : null}

      <View style={{ paddingHorizontal: 16, paddingTop: 18 }}>
        <Choice<ReminderTab> options={(Object.keys(t.tabs) as ReminderTab[]).map((v) => ({ value: v, label: t.tabs[v] }))} value={tab} onChange={(v) => v && setTab(v)} />
      </View>
      <SectionHead title={q.data ? String(q.data.pages[0].count) : ' '} />
      <Card>
        {q.isLoading ? (
          <ActivityIndicator color={p.tint} style={{ padding: 20 }} />
        ) : rows.length ? (
          rows.map((r, i) => (
            <View key={r.id}>
              {i ? <Groove inset={16} /> : null}
              <View style={{ padding: 14, gap: 4 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text size={15.5} weight="semibold" style={{ flex: 1 }} numberOfLines={1}>
                    {r.patient_name}
                  </Text>
                  <Chip tone={r.status === 'SENT' ? 'ok' : r.status === 'FAILED' ? 'danger' : 'plain'} label={t.status[r.status] ?? r.status} />
                </View>
                <Text size={13} tone="label2">
                  {[r.type, r.when ? new Date(r.when).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : null, r.follow_up_date ? `follow-up ${dayLabel(r.follow_up_date, 'en')}` : null]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
                {r.body ? (
                  <Text size={13.5} tone="label2" numberOfLines={3} style={{ marginTop: 4 }}>
                    {r.body}
                  </Text>
                ) : null}
              </View>
            </View>
          ))
        ) : (
          <Empty>{t.none}</Empty>
        )}
      </Card>
      {q.hasNextPage ? (
        <View style={{ alignItems: 'center', marginTop: 14 }}>
          <SmallKey label={q.isFetchingNextPage ? '…' : dx.loadMore} onPress={() => void q.fetchNextPage()} />
        </View>
      ) : null}
    </Screen>
  );
}
