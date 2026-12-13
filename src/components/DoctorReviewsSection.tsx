import { View } from 'react-native';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { doctorReviews, reviewStats } from '@/api/doctor';
import type { DoctorProfile } from '@/api/doctors';
import { bnDigits } from '@/i18n/format';
import { usePalette } from '@/theme';
import { Card, Chip, Groove, Row, SectionHead, SmallKey, Text } from '@/ui';

/** On a doctor's page for patients: degrees, what reviewers said, and the reviews themselves. */
export function DoctorReviewsSection({ d }: { d: DoctorProfile }) {
  const p = usePalette();
  const stats = useQuery({ queryKey: ['review-stats', d.id], queryFn: () => reviewStats(d.id) });
  const q = useInfiniteQuery({
    queryKey: ['doctor-reviews', d.id],
    queryFn: ({ pageParam }) => doctorReviews(d.id, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last, all) => (last.next ? all.length + 1 : undefined),
  });
  const rows = q.data?.pages.flatMap((x) => x.results) ?? [];
  const s = stats.data;
  const quals = d.higher_qualifications.filter((h) => h.qualification_name?.name);

  return (
    <View>
      {quals.length ? (
        <>
          <SectionHead title="ডিগ্রি" />
          <Card>
            {[d.mbbs_or_bds ? { key: 'mbbs', name: d.mbbs_or_bds } : null, ...quals.map((h, i) => ({ key: String(i), name: h.qualification_name!.name }))]
              .filter((x): x is { key: string; name: string } => !!x)
              .map((x, i) => (
                <View key={x.key}>
                  {i ? <Groove /> : null}
                  <Row title={x.name} />
                </View>
              ))}
          </Card>
        </>
      ) : null}

      {s && s.total_reviews_count ? (
        <>
          <SectionHead title={`রোগীরা যা বলেছেন · ${bnDigits(s.total_reviews_count)}`} />
          <Card>
            <View style={{ flexDirection: 'row' }}>
              {[
                [s.recommend_percent != null ? `${bnDigits(Math.round(s.recommend_percent))}%` : '—', 'অন্যকে দেখাতে বলবেন'],
                [s.chamber_experience_avg != null ? bnDigits(s.chamber_experience_avg.toFixed(1)) : '—', 'চেম্বারের অভিজ্ঞতা (৫-এ)'],
              ].map(([v, l], i) => (
                <View key={l} style={{ flex: 1, alignItems: 'center', paddingVertical: 14, paddingHorizontal: 6, borderLeftWidth: i ? 1 : 0, borderLeftColor: p.sep }}>
                  <Text display size={21}>
                    {v}
                  </Text>
                  <Text size={12.5} tone="label2" align="center">
                    {l}
                  </Text>
                </View>
              ))}
            </View>
            {s.symptom_outcomes.length ? (
              <>
                <Groove inset={0} />
                <View style={{ padding: 14, gap: 10 }}>
                  {s.symptom_outcomes.slice(0, 6).map((o) => (
                    <View key={o.id} style={{ gap: 5 }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                        <Text size={14}>{o.name_bn || o.name_en}</Text>
                        <Text size={13} tone="label2">{`${bnDigits(Math.round(o.improved_percent))}% ভালো হয়েছেন`}</Text>
                      </View>
                      <View style={{ height: 6, borderRadius: 3, backgroundColor: p.surface2, boxShadow: p.shadow.well, overflow: 'hidden' }}>
                        <View style={{ width: `${Math.max(2, o.improved_percent)}%`, height: 6, backgroundColor: o.improved_percent >= 80 ? p.ok : o.improved_percent >= 60 ? p.warn : p.label3 }} />
                      </View>
                    </View>
                  ))}
                </View>
              </>
            ) : null}
          </Card>
          {rows.map((r) => (
            <Card key={r.id} style={{ marginTop: 10 }}>
              <View style={{ padding: 14, gap: 6 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text size={15} weight="semibold" style={{ flex: 1 }} numberOfLines={1}>
                    {r.is_anonymous_review || !r.reviewer ? 'নাম প্রকাশ করেননি' : r.reviewer.full_name}
                  </Text>
                  {r.is_prescription_verified ? <Chip tone="ok" check label="প্রেসক্রিপশন দেখা" /> : null}
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {r.is_recommended_to_others != null ? <Chip tone={r.is_recommended_to_others ? 'ok' : 'plain'} label={r.is_recommended_to_others ? 'দেখাতে বলবেন' : 'দেখাতে বলবেন না'} /> : null}
                  {r.cured_by_treatment != null ? <Chip label={r.cured_by_treatment ? 'ভালো হয়েছেন' : 'ভালো হননি'} /> : null}
                </View>
                {r.symptoms?.length ? (
                  <Text size={13} tone="label2">
                    {r.symptoms.map((x) => x.name_bn || x.name).join(', ')}
                  </Text>
                ) : null}
                {r.comments ? <Text size={14.5}>{r.comments}</Text> : null}
                {r.doctor_reply ? (
                  <View style={{ marginTop: 4, padding: 10, borderRadius: 12, backgroundColor: p.surface2, boxShadow: p.shadow.well }}>
                    <Text size={12.5} weight="semibold" tone="label2">
                      ডাক্তারের উত্তর
                    </Text>
                    <Text size={14}>{r.doctor_reply}</Text>
                  </View>
                ) : null}
              </View>
            </Card>
          ))}
          {q.hasNextPage ? (
            <View style={{ alignItems: 'center', marginTop: 12 }}>
              <SmallKey label={q.isFetchingNextPage ? '…' : 'আরও রিভিউ'} onPress={() => void q.fetchNextPage()} />
            </View>
          ) : null}
        </>
      ) : null}
    </View>
  );
}
