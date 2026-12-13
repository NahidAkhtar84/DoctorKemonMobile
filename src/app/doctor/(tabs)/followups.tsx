import { useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';

import { drilldown, type DrillMetric, type DrillRow } from '@/api/doctor';
import { queueContext } from '@/api/scheduling';
import { FollowUpList } from '@/components/FollowUpList';
import { dx } from '@/i18n/doctorApp';
import { dayLabel } from '@/i18n/format';
import { usePalette } from '@/theme';
import { Card, Chip, Choice, Desk, Empty, Groove, HomeHeader, QueueHeaderSub, Row, SmallKey, Text } from '@/ui';

const t = dx.followUps;
type Tab = 'due' | 'created' | 'returned' | 'missing';
const METRIC: Record<Exclude<Tab, 'due'>, DrillMetric> = { created: 'follow_ups_created', returned: 'patients_returned', missing: 'patients_not_returned' };

/** Due (per chamber, bookable) plus the weekly report's three follow-up lists. */
export default function DoctorFollowUps() {
  const p = usePalette();
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>('due');
  const ctx = useQuery({ queryKey: ['queue-context'], queryFn: queueContext });
  const [chamberId, setChamberId] = useState<string | null>(null);
  const chamber = ctx.data?.chambers.find((c) => c.id === (chamberId ?? ctx.data?.default_chamber_id)) ?? null;

  return (
    <Desk>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 24 }}
        refreshControl={<RefreshControl refreshing={false} onRefresh={() => void qc.invalidateQueries({ queryKey: tab === 'due' ? ['follow-ups'] : ['drill'] })} tintColor={p.tint} />}
      >
        <HomeHeader
          title={t.title}
          sub={tab === 'due' && ctx.data ? <QueueHeaderSub chamber={chamber} chambers={ctx.data.chambers} date={null} onPick={setChamberId} pickTitle="Chamber" /> : undefined}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16 }}>
          <Choice<Tab> options={(Object.keys(t.tabs) as Tab[]).map((v) => ({ value: v, label: t.tabs[v] }))} value={tab} onChange={(v) => v && setTab(v)} />
        </ScrollView>
        {tab === 'due' ? (
          chamber && ctx.data ? (
            <FollowUpList chamberId={chamber.id} today={ctx.data.today} />
          ) : (
            <ActivityIndicator color={p.tint} style={{ marginTop: 30 }} />
          )
        ) : (
          <Drill metric={METRIC[tab]} lead={t.lead[tab]} />
        )}
      </ScrollView>
    </Desk>
  );
}

function Drill({ metric, lead }: { metric: DrillMetric; lead: string }) {
  const p = usePalette();
  const router = useRouter();
  const q = useInfiniteQuery({
    queryKey: ['drill', metric],
    queryFn: ({ pageParam }) => drilldown(metric, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last, all) => (last.next ? all.length + 1 : undefined),
  });
  const rows: DrillRow[] = q.data?.pages.flatMap((pg) => pg.results) ?? [];
  const count = q.data?.pages[0]?.count;

  return (
    <View>
      <Text size={14} tone="label2" style={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8 }}>
        {count != null ? `${count} · ${lead}` : lead}
      </Text>
      <Card>
        {q.isLoading ? (
          <ActivityIndicator color={p.tint} style={{ padding: 20 }} />
        ) : rows.length ? (
          rows.map((r, i) => (
            <View key={`${r.kind}-${r.id}`}>
              {i ? <Groove /> : null}
              <Row
                title={r.patient_name}
                meta={[dayLabel(r.date, 'en'), r.chamber_name, r.follow_up_date ? t.dueOn(dayLabel(r.follow_up_date, 'en')) : null].filter(Boolean).join(' · ')}
                trailing={r.follow_up_status === 'booked' ? <Chip tone="ok" check label={t.booked} /> : null}
                onPress={r.patient_openable ? () => router.push({ pathname: '/doctor/patient', params: { phone: r.patient_phone, name: r.patient_name } }) : undefined}
              />
            </View>
          ))
        ) : (
          <Empty>{q.isError ? dx.loadFailed : dx.none}</Empty>
        )}
      </Card>
      {q.hasNextPage ? (
        <View style={{ alignItems: 'center', marginTop: 14 }}>
          <SmallKey label={q.isFetchingNextPage ? '…' : dx.loadMore} onPress={() => void q.fetchNextPage()} />
        </View>
      ) : null}
    </View>
  );
}
