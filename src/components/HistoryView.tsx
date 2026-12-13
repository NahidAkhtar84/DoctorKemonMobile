import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, type ScrollViewInstance, View } from 'react-native';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { CONSULTED, type Appointment, type HistoryPage, type HistoryQuery } from '@/api/scheduling';
import { useDesk } from '@/i18n/desk';
import { dayLabel, num } from '@/i18n/format';
import { useLang, usePalette } from '@/theme';
import { Card, Choice, Chip, Empty, Field, Groove, Row, SerialBadge, SmallKey, Text } from '@/ui';
import { addDays } from './DayStepper';

type Range = 'd30' | 'd60' | 'd90' | 'month' | 'all';

/**
 * Past appointments with the web's day histogram: tap a bar to see that day,
 * filter by range/status, search by name or phone, page through results.
 * `load` decides scope (one chamber, or all of a doctor's chambers).
 */
export function HistoryView({ scope, today, load, onOpen, header }: { scope: string; today: string; load: (q: HistoryQuery) => Promise<HistoryPage>; onOpen: (a: Appointment) => void; header?: React.ReactNode }) {
  const p = usePalette();
  const t = useDesk();
  const lang = useLang();
  const [range, setRange] = useState<Range>('d90');
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [focus, setFocus] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  // Debounce search typing.
  useEffect(() => {
    const id = setTimeout(() => setQ(search.trim()), 350);
    return () => clearTimeout(id);
  }, [search]);
  // A new filter starts again at page 1.
  const filterKey = [range, status, q, focus, scope].join('|');
  const [lastKey, setLastKey] = useState(filterKey);
  if (filterKey !== lastKey) {
    setLastKey(filterKey);
    setPage(1);
  }

  const query = useMemo<HistoryQuery>(() => {
    const base: HistoryQuery = { page, status: status || undefined, q: q || undefined, date: focus ?? undefined };
    if (range === 'all') return { ...base, range: 'all' };
    if (range === 'month') return { ...base, from: `${today.slice(0, 8)}01`, to: today };
    const days = range === 'd30' ? 30 : range === 'd60' ? 60 : 90;
    return { ...base, from: addDays(today, -(days - 1)), to: today };
  }, [range, status, q, focus, page, today]);

  const h = useQuery({ queryKey: ['history', scope, query], queryFn: () => load(query), placeholderData: keepPreviousData });
  const data = h.data;

  return (
    <View>
      {header}
      <View style={{ paddingHorizontal: 16, gap: 10 }}>
        <Field value={search} onChange={setSearch} placeholder={t.search} autoCapitalize="none" style={{ marginTop: 4 }} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          <Choice<Range> options={(['d30', 'd60', 'd90', 'month', 'all'] as Range[]).map((v) => ({ value: v, label: t.range[v] }))} value={range} onChange={(v) => v && setRange(v)} />
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <Choice<string> options={Object.keys(t.statusF).map((v) => ({ value: v, label: t.statusF[v] }))} value={status} onChange={(v) => setStatus(v ?? '')} />
        </ScrollView>
      </View>

      {data?.histogram?.length ? <Histogram days={data.histogram} focus={focus} onPick={(d) => setFocus((f) => (f === d ? null : d))} /> : null}
      {focus ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20, marginTop: 6 }}>
          <Chip tone="tint" label={t.focus(dayLabel(focus, lang))} />
          <Text size={13.5} weight="semibold" tone="tint" onPress={() => setFocus(null)} accessibilityRole="button">
            {t.clearFocus}
          </Text>
        </View>
      ) : null}

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 18, paddingBottom: 8 }}>
        <Text size={13.5} weight="semibold" tone="label2">
          {data ? t.results(num(data.count, lang)) : ' '}
        </Text>
        {h.isFetching ? <ActivityIndicator size="small" color={p.tint} /> : null}
      </View>
      <Card style={{ marginHorizontal: 16 }}>
        {h.isLoading ? (
          <ActivityIndicator color={p.tint} style={{ padding: 24 }} />
        ) : data?.results.length ? (
          data.results.map((a, i) => (
            <View key={a.id}>
              {i ? <Groove /> : null}
              <Row
                leading={<SerialBadge value={num(a.serial_number, lang)} state={CONSULTED.includes(a.status) ? 'done' : a.status === 'ATTENDED' ? 'arrived' : 'booked'} />}
                title={a.patient_name}
                meta={[dayLabel(a.appointment_date, lang), a.chamber_name, statusWord(a, t)].filter(Boolean).join(' · ')}
                onPress={() => onOpen(a)}
              />
            </View>
          ))
        ) : (
          <Empty>{t.noHistory}</Empty>
        )}
      </Card>
      {data && data.num_pages > 1 ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16, marginTop: 14 }}>
          <SmallKey label={t.prev} disabled={page <= 1} onPress={() => setPage((n) => n - 1)} />
          <Text size={14} tone="label2">
            {t.page(num(data.page, lang), num(data.num_pages, lang))}
          </Text>
          <SmallKey label={t.next} disabled={page >= data.num_pages} onPress={() => setPage((n) => n + 1)} />
        </View>
      ) : null}
    </View>
  );
}

function statusWord(a: Appointment, t: ReturnType<typeof useDesk>) {
  if (a.status === 'CANCELLED') return t.statusF.CANCELLED;
  if (CONSULTED.includes(a.status)) return t.statusF.consulted;
  if (a.status === 'ATTENDED') return t.statusF.attended;
  return t.statusF.SCHEDULED;
}

function Histogram({ days, focus, onPick }: { days: HistoryPage['histogram']; focus: string | null; onPick: (d: string) => void }) {
  const p = usePalette();
  const lang = useLang();
  const max = Math.max(1, ...days.map((d) => d.count));
  const ref = useRef<ScrollViewInstance>(null);
  return (
    <ScrollView
      ref={ref}
      horizontal
      showsHorizontalScrollIndicator={false}
      onContentSizeChange={() => ref.current?.scrollToEnd({ animated: false })}
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, alignItems: 'flex-end', gap: 3, height: 104 }}
    >
      {days.map((d) => {
        const on = focus === d.date;
        const hgt = d.count ? Math.max(6, (d.count / max) * 80) : 2;
        const done = d.count ? (d.consulted / d.count) * hgt : 0;
        return (
          <Pressable
            key={d.date}
            accessibilityRole="button"
            accessibilityLabel={`${dayLabel(d.date, lang)} · ${num(d.count, lang)}`}
            disabled={!d.count}
            onPress={() => onPick(d.date)}
            hitSlop={{ top: 20, bottom: 6 }}
            style={{ width: 8, height: hgt, borderRadius: 3, overflow: 'hidden', justifyContent: 'flex-end', backgroundColor: on ? p.tint : p.tintSoft, opacity: focus && !on ? 0.5 : 1 }}
          >
            <View style={{ height: done, backgroundColor: on ? p.onTint : p.tint, opacity: on ? 0.5 : 0.85 }} />
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
