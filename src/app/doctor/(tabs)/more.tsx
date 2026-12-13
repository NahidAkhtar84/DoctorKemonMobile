import { useState } from 'react';
import { Linking, ScrollView, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { useQuery } from '@tanstack/react-query';

import { WEB_URL } from '@/api/client';
import { myDoctorProfile, mySubscription } from '@/api/doctor';
import { queueContext, type QueueChamber } from '@/api/scheduling';
import { ChamberSettingsSheet } from '@/components/ChamberSettingsSheet';
import { AssistantsSheet } from '@/components/ChamberTeamSheets';
import { dx } from '@/i18n/doctorApp';
import { dayLabel } from '@/i18n/format';
import { useSession } from '@/state/session';
import { usePalette } from '@/theme';
import { ask, Card, Chip, Desk, Groove, HomeHeader, Icon, Row, SectionHead } from '@/ui';
import type { IconName } from '@/ui/icons';

const t = dx.more;

/** Everything that isn't daily work: profile, reports, chamber setup, plan, account. */
export default function DoctorMore() {
  const p = usePalette();
  const router = useRouter();
  const user = useSession((s) => s.user);
  const profile = useQuery({ queryKey: ['my-doctor-profile'], queryFn: myDoctorProfile });
  const sub = useQuery({ queryKey: ['subscription'], queryFn: mySubscription, staleTime: 5 * 60_000 });
  const ctx = useQuery({ queryKey: ['queue-context'], queryFn: queueContext });
  const [sheet, setSheet] = useState<{ kind: 'settings' | 'assistants'; chamber: QueueChamber } | null>(null);

  /** One chamber opens straight away; several ask which. */
  function forChamber(kind: 'settings' | 'assistants') {
    const list = ctx.data?.chambers ?? [];
    if (list.length === 1) return setSheet({ kind, chamber: list[0] });
    if (!list.length) return ask(dx.none);
    ask(
      kind === 'settings' ? t.settings : t.assistants,
      undefined,
      [...list.map((c) => ({ label: c.chamber_name, onPress: () => setSheet({ kind, chamber: c }) })), { label: 'Cancel', style: 'cancel' as const }],
    );
  }

  const pct = profile.data?.profile_completion_percentage;
  const s = sub.data;
  const planMeta = s ? (s.is_active ? [dx.plan.active, s.covered_until ? dx.plan.until(dayLabel(s.covered_until.slice(0, 10), 'en')) : null].filter(Boolean).join(' · ') : dx.plan.ended) : undefined;

  const group = (items: { label: string; icon: IconName; meta?: string; onPress: () => void; trailing?: React.ReactNode }[]) => (
    <Card>
      {items.map((it, i) => (
        <View key={it.label}>
          {i ? <Groove /> : null}
          <Row leading={<Icon name={it.icon} color={p.tint} />} title={it.label} meta={it.meta} trailing={it.trailing ?? <Icon name="cr" size={18} color={p.label3} />} onPress={it.onPress} />
        </View>
      ))}
    </Card>
  );
  const go = (href: Href) => () => router.push(href);

  return (
    <Desk>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <HomeHeader title={t.title} />
        {group([
          {
            label: profile.data?.user?.name_en || user?.nameEn || t.profile,
            icon: 'stetho',
            meta: pct != null ? t.profileSub(Math.round(pct)) : t.profile,
            onPress: go('/doctor/profile'),
          },
          ...(profile.data?.slug ? [{ label: t.publicProfile, icon: 'globe' as const, onPress: () => void Linking.openURL(`${WEB_URL}/doctor/profile/${profile.data!.slug}`) }] : []),
        ])}

        <SectionHead title="Reports" />
        {group([
          { label: t.history, icon: 'history', onPress: go('/doctor/history') },
          { label: t.earnings, icon: 'money', onPress: go('/doctor/earnings') },
          { label: t.reminders, icon: 'bell', onPress: go('/doctor/reminders') },
          { label: t.reviews, icon: 'star', onPress: go('/doctor/reviews') },
          { label: t.views, icon: 'eye', onPress: go('/doctor/views') },
        ])}

        <SectionHead title="Chamber" />
        {group([
          { label: t.settings, icon: 'sliders', onPress: () => forChamber('settings') },
          { label: t.assistants, icon: 'users', onPress: () => forChamber('assistants') },
        ])}

        <SectionHead title="Account" />
        {group([
          {
            label: t.subscription,
            icon: 'card',
            meta: planMeta,
            onPress: go('/doctor/subscription'),
            trailing: s?.renewal_warning ? <Chip tone="warn" label={dx.plan.daysLeft(s.days_remaining)} /> : undefined,
          },
          { label: t.account, icon: 'user', onPress: go('/account') },
          { label: t.web, icon: 'globe', onPress: () => void Linking.openURL(WEB_URL) },
        ])}
      </ScrollView>
      <ChamberSettingsSheet chamberId={sheet?.chamber.id ?? null} visible={sheet?.kind === 'settings'} onClose={() => setSheet(null)} role="doctor" />
      <AssistantsSheet chamberId={sheet?.chamber.id ?? null} chamberName={sheet?.chamber.chamber_name} visible={sheet?.kind === 'assistants'} onClose={() => setSheet(null)} />
    </Desk>
  );
}
