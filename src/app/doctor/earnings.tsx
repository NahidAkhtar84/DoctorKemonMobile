import { useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';

import { earnings } from '@/api/doctor';
import { queueContext } from '@/api/scheduling';
import { addDays } from '@/components/DayStepper';
import { Screen } from '@/components/Screen';
import { dx } from '@/i18n/doctorApp';
import { dayLabel, taka } from '@/i18n/format';
import { usePalette } from '@/theme';
import { Card, Chip, Choice, Empty, Groove, Row, SectionHead, Text } from '@/ui';

const t = dx.earnings;
type Preset = 'today' | 'week' | 'month' | 'last_month';

function rangeOf(preset: Preset, today: string): [string, string] {
  const [y, m] = today.split('-').map(Number);
  if (preset === 'today') return [today, today];
  if (preset === 'week') return [addDays(today, -6), today];
  if (preset === 'month') return [`${today.slice(0, 8)}01`, today];
  const first = new Date(Date.UTC(y, m - 2, 1));
  const last = new Date(Date.UTC(y, m - 1, 0));
  return [first.toISOString().slice(0, 10), last.toISOString().slice(0, 10)];
}

/** Consultation money for a period: earned vs collected, a bar per day (or month), and the ledger. */
export default function DoctorEarnings() {
  const p = usePalette();
  const ctx = useQuery({ queryKey: ['queue-context'], queryFn: queueContext });
  const today = ctx.data?.today;
  const [preset, setPreset] = useState<Preset>('month');
  const [ledger, setLedger] = useState<'all' | 'unpaid'>('all');
  const [from, to] = today ? rangeOf(preset, today) : ['', ''];
  const q = useQuery({ queryKey: ['earnings', from, to], queryFn: () => earnings(from, to), enabled: !!today });
  const d = q.data;

  const consulted = useMemo(() => (d?.appointments ?? []).filter((a) => a.fee_amount && Number(a.fee_amount) > 0), [d]);
  const bars = useMemo(() => {
    if (!d) return [];
    const byMonth = (new Date(d.to).getTime() - new Date(d.from).getTime()) / 86_400_000 > 62;
    const map = new Map<string, { earned: number; paid: number }>();
    for (const a of consulted) {
      const k = byMonth ? a.appointment_date.slice(0, 7) : a.appointment_date;
      const row = map.get(k) ?? { earned: 0, paid: 0 };
      row.earned += Number(a.fee_amount);
      if (a.fees_paid) row.paid += Number(a.fee_amount);
      map.set(k, row);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [d, consulted]);
  const max = Math.max(1, ...bars.map(([, v]) => v.earned));
  const list = ledger === 'unpaid' ? consulted.filter((a) => !a.fees_paid) : consulted;

  return (
    <Screen title={t.title} onRefresh={() => void q.refetch()} refreshing={q.isRefetching}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 4 }}>
        <Choice<Preset> options={(Object.keys(t.presets) as Preset[]).map((v) => ({ value: v, label: t.presets[v] }))} value={preset} onChange={(v) => v && setPreset(v)} />
      </ScrollView>
      {!d ? (
        <ActivityIndicator color={p.tint} style={{ marginTop: 30 }} />
      ) : (
        <>
          <Text size={13.5} tone="label2" style={{ paddingHorizontal: 20, paddingTop: 14 }}>
            {d.from === d.to ? dayLabel(d.from, 'en') : `${dayLabel(d.from, 'en')} – ${dayLabel(d.to, 'en')}`}
          </Text>
          <Card style={{ marginTop: 8 }}>
            <View style={{ flexDirection: 'row' }}>
              {[
                [taka(d.summary.total_earned, 'en'), t.earned],
                [taka(d.summary.total_paid, 'en'), t.collected],
                [taka(d.summary.total_unpaid, 'en'), t.toCollect],
              ].map(([v, l], i) => (
                <View key={l} style={{ flex: 1, alignItems: 'center', paddingVertical: 14, borderLeftWidth: i ? 1 : 0, borderLeftColor: p.sep }}>
                  <Text display size={18} numberOfLines={1} adjustsFontSizeToFit>
                    {v}
                  </Text>
                  <Text size={12} tone="label2">
                    {l}
                  </Text>
                </View>
              ))}
            </View>
            <Groove inset={0} />
            <Text size={13} tone="label2" style={{ padding: 12, textAlign: 'center' }}>
              {[`${d.summary.total_consulted} ${t.consulted.toLowerCase()}`, d.summary.charity_count ? t.charity(d.summary.charity_count) : null].filter(Boolean).join(' · ')}
            </Text>
          </Card>

          {bars.length > 1 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 18, gap: 6, alignItems: 'flex-end', height: 140 }}>
              {bars.map(([k, v]) => (
                <View key={k} style={{ alignItems: 'center', gap: 4 }} accessible accessibilityLabel={`${k}: ${taka(v.earned, 'en')}`}>
                  <View style={{ width: 14, height: Math.max(4, (v.earned / max) * 96), borderRadius: 4, backgroundColor: p.tintSoft, justifyContent: 'flex-end', overflow: 'hidden' }}>
                    <View style={{ height: v.earned ? (v.paid / v.earned) * Math.max(4, (v.earned / max) * 96) : 0, backgroundColor: p.tint }} />
                  </View>
                  <Text size={10} tone="label3">
                    {k.length === 7 ? k.slice(5) : k.slice(8)}
                  </Text>
                </View>
              ))}
            </ScrollView>
          ) : null}

          <SectionHead
            title={`${list.length}`}
            right={<Choice<'all' | 'unpaid'> options={[{ value: 'all', label: t.ledger.all }, { value: 'unpaid', label: t.ledger.unpaid }]} value={ledger} onChange={(v) => v && setLedger(v)} />}
          />
          <Card>
            {list.length ? (
              list.map((a, i) => (
                <View key={a.id}>
                  {i ? <Groove /> : null}
                  <Row
                    title={a.patient_name}
                    meta={[dayLabel(a.appointment_date, 'en'), a.chamber_name, a.is_charity ? 'charity' : null].filter(Boolean).join(' · ')}
                    trailing={
                      <View style={{ alignItems: 'flex-end', gap: 4 }}>
                        <Text weight="semibold">{taka(a.fee_amount, 'en')}</Text>
                        <Chip tone={a.fees_paid ? 'ok' : 'warn'} check={a.fees_paid} label={a.fees_paid ? t.paid : t.due} />
                      </View>
                    }
                  />
                </View>
              ))
            ) : (
              <Empty>{t.none}</Empty>
            )}
          </Card>
        </>
      )}
    </Screen>
  );
}
