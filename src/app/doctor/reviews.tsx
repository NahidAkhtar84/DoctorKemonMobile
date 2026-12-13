import { ActivityIndicator, View } from 'react-native';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { doctorReviews, reviewStats } from '@/api/doctor';
import { Screen } from '@/components/Screen';
import { dx } from '@/i18n/doctorApp';
import { useSession } from '@/state/session';
import { usePalette } from '@/theme';
import { Card, Chip, Empty, Groove, SectionHead, SmallKey, Text } from '@/ui';

const t = dx.reviews;

/** What patients said: the summary numbers, symptom outcomes, then every review. */
export default function DoctorReviews() {
  const p = usePalette();
  const profileId = useSession((s) => s.user?.doctorProfileId) ?? '';
  const stats = useQuery({ queryKey: ['review-stats', profileId], queryFn: () => reviewStats(profileId), enabled: !!profileId });
  const q = useInfiniteQuery({
    queryKey: ['doctor-reviews', profileId],
    queryFn: ({ pageParam }) => doctorReviews(profileId, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last, all) => (last.next ? all.length + 1 : undefined),
    enabled: !!profileId,
  });
  const rows = q.data?.pages.flatMap((x) => x.results) ?? [];
  const s = stats.data;

  return (
    <Screen title={t.title} onRefresh={() => void q.refetch()} refreshing={q.isRefetching}>
      {s ? (
        <>
          <Card style={{ marginTop: 4 }}>
            <View style={{ flexDirection: 'row' }}>
              {[
                [s.total_average_rating != null ? s.total_average_rating.toFixed(1) : '—', t.avg],
                [s.recommend_percent != null ? `${Math.round(s.recommend_percent)}%` : '—', t.recommend],
                [s.chamber_experience_avg != null ? s.chamber_experience_avg.toFixed(1) : '—', t.chamber],
              ].map(([v, l], i) => (
                <View key={l} style={{ flex: 1, alignItems: 'center', paddingVertical: 14, paddingHorizontal: 4, borderLeftWidth: i ? 1 : 0, borderLeftColor: p.sep }}>
                  <Text display size={21}>
                    {v}
                  </Text>
                  <Text size={12} tone="label2" align="center">
                    {l}
                  </Text>
                </View>
              ))}
            </View>
            <Groove inset={0} />
            <Text size={13} tone="label2" align="center" style={{ padding: 10 }}>
              {t.count(s.total_reviews_count)}
            </Text>
          </Card>
          {s.symptom_outcomes.length ? (
            <>
              <SectionHead title={t.outcomes} />
              <Card>
                <View style={{ padding: 14, gap: 12 }}>
                  {s.symptom_outcomes.map((o) => (
                    <View key={o.id} style={{ gap: 6 }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                        <Text size={14.5}>{o.name_en}</Text>
                        <Text size={13} tone="label2">{`${t.improved(Math.round(o.improved_percent))} · ${o.review_count}`}</Text>
                      </View>
                      <View style={{ height: 6, borderRadius: 3, backgroundColor: p.surface2, boxShadow: p.shadow.well, overflow: 'hidden' }}>
                        <View style={{ width: `${Math.max(2, o.improved_percent)}%`, height: 6, backgroundColor: o.improved_percent >= 80 ? p.ok : o.improved_percent >= 60 ? p.warn : p.label3 }} />
                      </View>
                    </View>
                  ))}
                </View>
              </Card>
            </>
          ) : null}
        </>
      ) : null}

      <SectionHead title={q.data ? t.count(q.data.pages[0].count) : ' '} />
      {q.isLoading ? (
        <ActivityIndicator color={p.tint} style={{ marginTop: 20 }} />
      ) : rows.length ? (
        rows.map((r) => (
          <Card key={r.id} style={{ marginBottom: 10 }}>
            <View style={{ padding: 14, gap: 6 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text size={15} weight="semibold" style={{ flex: 1 }} numberOfLines={1}>
                  {r.reviewer?.full_name ?? t.anonymous}
                </Text>
                <Text size={12.5} tone="label3">
                  {new Date(r.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {r.chamber_experience_rating != null ? <Chip tone="tint" label={`★ ${r.chamber_experience_rating}`} /> : null}
                {r.is_recommended_to_others != null ? <Chip tone={r.is_recommended_to_others ? 'ok' : 'plain'} label={r.is_recommended_to_others ? 'Recommends' : 'Does not recommend'} /> : null}
                {r.cured_by_treatment != null ? <Chip tone={r.cured_by_treatment ? 'ok' : 'plain'} label={r.cured_by_treatment ? 'Got better' : 'Not better'} /> : null}
                {r.is_prescription_verified ? <Chip tone="ok" check label={t.verified} /> : null}
              </View>
              {r.symptoms?.length ? (
                <Text size={13} tone="label2">
                  {r.symptoms.map((x) => x.name).join(', ')}
                </Text>
              ) : null}
              {r.comments ? <Text size={14.5}>{r.comments}</Text> : null}
              {r.follow_up_comment ? (
                <Text size={14} tone="label2">
                  {r.follow_up_comment}
                </Text>
              ) : null}
              {r.chamber_name ? (
                <Text size={12.5} tone="label3">
                  {r.chamber_name}
                </Text>
              ) : null}
              {r.doctor_reply ? (
                <View style={{ marginTop: 6, padding: 10, borderRadius: 12, backgroundColor: p.surface2, boxShadow: p.shadow.well }}>
                  <Text size={12.5} weight="semibold" tone="label2">
                    {t.reply}
                  </Text>
                  <Text size={14}>{r.doctor_reply}</Text>
                </View>
              ) : null}
            </View>
          </Card>
        ))
      ) : (
        <Card>
          <Empty>{t.none}</Empty>
        </Card>
      )}
      {q.hasNextPage ? (
        <View style={{ alignItems: 'center', marginTop: 6 }}>
          <SmallKey label={q.isFetchingNextPage ? '…' : dx.loadMore} onPress={() => void q.fetchNextPage()} />
        </View>
      ) : null}
    </Screen>
  );
}
