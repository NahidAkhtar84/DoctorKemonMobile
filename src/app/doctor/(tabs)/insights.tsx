import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { doctorStats, mySubscription, weeklyReport, type WeeklyReport } from '@/api/doctor';
import { dx } from '@/i18n/doctorApp';
import { dayLabel, taka } from '@/i18n/format';
import { usePalette } from '@/theme';
import { Card, Desk, Groove, HomeHeader, Icon, Row, SectionHead, Text } from '@/ui';
import type { IconName } from '@/ui/icons';

const t = dx.insights;
const WEEK_KEYS: (keyof WeeklyReport)[] = ['patients_seen', 'follow_ups_created', 'reminders_sent', 'patients_returned', 'patients_not_returned', 'follow_ups_scheduled_next_7_days'];

/** The web dashboard: practice numbers, the weekly report, and the doors to each deeper page. */
export default function DoctorInsights() {
  const p = usePalette();
  const router = useRouter();
  const qc = useQueryClient();
  const stats = useQuery({ queryKey: ['doctor-stats'], queryFn: doctorStats });
  const week = useQuery({ queryKey: ['weekly-report'], queryFn: weeklyReport });
  const sub = useQuery({ queryKey: ['subscription'], queryFn: mySubscription, staleTime: 5 * 60_000 });
  const s = stats.data;

  const links: { label: string; icon: IconName; href: Href }[] = [
    { label: t.open.earnings, icon: 'money', href: '/doctor/earnings' },
    { label: t.open.reminders, icon: 'bell', href: '/doctor/reminders' },
    { label: t.open.reviews, icon: 'star', href: '/doctor/reviews' },
    { label: t.open.views, icon: 'eye', href: '/doctor/views' },
    { label: t.open.history, icon: 'history', href: '/doctor/history' },
  ];

  return (
    <Desk>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 24 }}
        refreshControl={
          <RefreshControl
            refreshing={stats.isRefetching}
            onRefresh={() => {
              void qc.invalidateQueries({ queryKey: ['doctor-stats'] });
              void qc.invalidateQueries({ queryKey: ['weekly-report'] });
            }}
            tintColor={p.tint}
          />
        }
      >
        <HomeHeader title={t.title} />

        {sub.data?.renewal_warning ? (
          <Card style={{ marginBottom: 12 }}>
            <Row
              leading={<Icon name="clock" color={p.warn} />}
              title={dx.renewal(sub.data.days_remaining)}
              trailing={
                <Text size={14} weight="semibold" tone="tint">
                  {dx.renew}
                </Text>
              }
              onPress={() => router.push('/doctor/subscription')}
            />
          </Card>
        ) : null}

        {!s ? (
          <ActivityIndicator color={p.tint} style={{ marginTop: 30 }} />
        ) : (
          <>
            <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 16 }}>
              <Tile label={t.today} value={String(s.today_total)} />
              <Tile label={t.month} value={String(s.month_total)} />
              <Tile label={t.followUpsPending} value={String(s.follow_ups_pending)} onPress={() => router.push('/doctor/followups')} />
            </View>
            <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginTop: 10 }}>
              <Tile label={t.attendance} value={`${Math.round(s.attendance_rate)}%`} />
              <Tile label={t.met} value={`${Math.round(s.doctor_meet_rate)}%`} />
            </View>
            <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginTop: 10 }}>
              <Tile label={t.earnedMonth} value={taka(s.month_earned, 'en')} sub={`${t.collectedMonth} ${taka(s.month_paid, 'en')}`} onPress={() => router.push('/doctor/earnings')} />
              <Tile label={t.lifetime} value={taka(s.lifetime_earned, 'en')} sub={`${t.collectedMonth} ${taka(s.lifetime_paid, 'en')}`} />
            </View>

            {s.per_chamber_month.length > 1 ? (
              <>
                <SectionHead title={t.perChamber} />
                <Card>
                  {s.per_chamber_month.map((c, i) => (
                    <View key={c.chamber_id}>
                      {i ? <Groove /> : null}
                      <Row title={c.chamber_name} trailing={<Text weight="semibold">{String(c.count)}</Text>} />
                    </View>
                  ))}
                </Card>
              </>
            ) : null}
          </>
        )}

        {week.data ? (
          <>
            <SectionHead
              title={t.week}
              right={week.data.period_start && week.data.period_end ? `${dayLabel(week.data.period_start, 'en')} – ${dayLabel(week.data.period_end, 'en')}` : undefined}
            />
            <Card>
              {WEEK_KEYS.map((k, i) => (
                <View key={k}>
                  {i ? <Groove inset={16} /> : null}
                  <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 }}>
                    <Text size={15} style={{ flex: 1 }}>
                      {t.weekRows[k]}
                    </Text>
                    <Text display size={18}>
                      {String(week.data![k] ?? 0)}
                    </Text>
                  </View>
                </View>
              ))}
            </Card>
          </>
        ) : null}

        <Card style={{ marginTop: 24 }}>
          {links.map((l, i) => (
            <View key={l.label}>
              {i ? <Groove /> : null}
              <Row leading={<Icon name={l.icon} color={p.tint} />} title={l.label} trailing={<Icon name="cr" size={18} color={p.label3} />} onPress={() => router.push(l.href)} />
            </View>
          ))}
        </Card>
      </ScrollView>
    </Desk>
  );
}

function Tile({ label, value, sub, onPress }: { label: string; value: string; sub?: string; onPress?: () => void }): ReactNode {
  const p = usePalette();
  return (
    <Card style={{ flex: 1, marginHorizontal: 0 }}>
      <Pressable
        disabled={!onPress}
        accessibilityRole={onPress ? 'button' : undefined}
        onPress={onPress}
        style={({ pressed }) => ({ padding: 12, minHeight: 76, borderRadius: 16, boxShadow: pressed ? p.shadow.well : undefined })}
      >
        <Text size={12.5} tone="label2" numberOfLines={1}>
          {label}
        </Text>
        <Text display size={21} style={{ marginTop: 4 }} numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </Text>
        {sub ? (
          <Text size={12} tone="label3" numberOfLines={1}>
            {sub}
          </Text>
        ) : null}
      </Pressable>
    </Card>
  );
}
