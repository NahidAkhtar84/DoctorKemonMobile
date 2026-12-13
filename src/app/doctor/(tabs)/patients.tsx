import { useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useInfiniteQuery } from '@tanstack/react-query';

import { doctorPatients, type PatientListRow, type PatientSort } from '@/api/doctor';
import { dx } from '@/i18n/doctorApp';
import { dayLabel } from '@/i18n/format';
import { toLocalDigits } from '@/lib/phone';
import { usePalette } from '@/theme';
import { Card, Chip, Choice, Desk, Empty, Field, Groove, HomeHeader, Icon, Row, SectionHead } from '@/ui';

const t = dx.patients;

/** Everyone who has visited, searchable and sortable; a row opens their history. */
export default function DoctorPatients() {
  const p = usePalette();
  const router = useRouter();
  const [sort, setSort] = useState<PatientSort>('date_desc');
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  useEffect(() => {
    const id = setTimeout(() => setSearch(input.trim()), 350);
    return () => clearTimeout(id);
  }, [input]);

  const q = useInfiniteQuery({
    queryKey: ['doctor-patients', sort, search],
    queryFn: ({ pageParam }) => doctorPatients({ sort, search, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page * last.page_size < last.count ? last.page + 1 : undefined),
  });
  const rows = q.data?.pages.flatMap((pg) => pg.results) ?? [];
  const count = q.data?.pages[0]?.count;

  const open = (r: PatientListRow) => router.push({ pathname: '/doctor/patient', params: { phone: r.phone, name: r.name } });

  return (
    <Desk>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 24 }}
        scrollEventThrottle={200}
        onScroll={({ nativeEvent: e }) => {
          // Fetch the next page as the end of the list comes into view.
          if (e.layoutMeasurement.height + e.contentOffset.y >= e.contentSize.height - 400 && q.hasNextPage && !q.isFetchingNextPage) void q.fetchNextPage();
        }}
        refreshControl={<RefreshControl refreshing={q.isRefetching && !q.isFetchingNextPage} onRefresh={() => void q.refetch()} tintColor={p.tint} />}
      >
        <HomeHeader title={t.title} />
        <View style={{ paddingHorizontal: 16, gap: 12 }}>
          <Field value={input} onChange={setInput} placeholder={t.search} autoCapitalize="none" autoCorrect={false} returnKeyType="search" style={{ marginTop: 0 }} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <Choice<PatientSort> options={(Object.keys(t.sort) as PatientSort[]).map((v) => ({ value: v, label: t.sort[v] }))} value={sort} onChange={(v) => v && setSort(v)} />
          </ScrollView>
        </View>
        <SectionHead title={count != null ? t.count(count) : ' '} />
        <Card>
          {q.isLoading ? (
            <ActivityIndicator color={p.tint} style={{ padding: 24 }} />
          ) : rows.length ? (
            rows.map((r, i) => (
              <View key={r.phone}>
                {i ? <Groove inset={16} /> : null}
                <Row
                  title={r.name || `+880 ${toLocalDigits(r.phone)}`}
                  meta={[
                    [r.gender === 'F' ? 'F' : r.gender === 'M' ? 'M' : null, r.age].filter((x) => x != null).join(' '),
                    t.visits(r.visit_count),
                    r.last_appointment_date ? t.last(dayLabel(r.last_appointment_date, 'en')) : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                  trailing={
                    r.access_status === 'APPROVED' || r.access_status === 'PENDING' ? (
                      <Chip tone={r.access_status === 'APPROVED' ? 'ok' : 'warn'} check={r.access_status === 'APPROVED'} label={t.access[r.access_status]} />
                    ) : (
                      <Icon name="cr" size={18} color={p.label3} />
                    )
                  }
                  onPress={() => open(r)}
                />
              </View>
            ))
          ) : (
            <Empty>{q.isError ? dx.loadFailed : t.none}</Empty>
          )}
        </Card>
        {q.isFetchingNextPage ? <ActivityIndicator color={p.tint} style={{ margin: 16 }} /> : null}
      </ScrollView>
    </Desk>
  );
}
