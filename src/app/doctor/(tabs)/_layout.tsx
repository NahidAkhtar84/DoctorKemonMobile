import { Tabs } from 'expo-router/js-tabs';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { View } from 'react-native';

import { mySubscription } from '@/api/doctor';
import { dx } from '@/i18n/doctorApp';
import { useSession } from '@/state/session';
import { usePalette } from '@/theme';
import { Card, Desk, HomeHeader, Icon, Key, TabBar, Text, type TabMeta } from '@/ui';

const TABS: TabMeta = {
  index: { label: dx.tabs.today, icon: 'today' },
  patients: { label: dx.tabs.patients, icon: 'users' },
  followups: { label: dx.tabs.followUps, icon: 'repeat' },
  insights: { label: dx.tabs.insights, icon: 'chart' },
  more: { label: dx.tabs.more, icon: 'user' },
};

/**
 * The doctor's five tabs. Two gates sit in front, as on the web: a doctor
 * still under verification sees only that notice, and when the subscription
 * gate is on with no active plan, every tab gives way to "See plans" (the
 * server refuses those calls anyway).
 */
export default function DoctorTabs() {
  const verified = useSession((s) => s.user?.verified !== false);
  const sub = useQuery({ queryKey: ['subscription'], queryFn: mySubscription, staleTime: 5 * 60_000 });

  if (!verified) return <Gate kind="verify" />;
  if (sub.data?.gate_enabled && !sub.data.is_active) return <Gate kind="plan" />;

  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} tabs={TABS} />}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="patients" />
      <Tabs.Screen name="followups" />
      <Tabs.Screen name="insights" />
      <Tabs.Screen name="more" />
    </Tabs>
  );
}

function Gate({ kind }: { kind: 'verify' | 'plan' }) {
  const p = usePalette();
  const router = useRouter();
  const t = kind === 'verify' ? dx.gate.verify : dx.gate.plan;
  return (
    <Desk>
      <HomeHeader />
      <Card style={{ marginTop: 24 }}>
        <View style={{ padding: 22, gap: 10, alignItems: 'flex-start' }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: p.tintSoft, alignItems: 'center', justifyContent: 'center', boxShadow: p.shadow.well }}>
            <Icon name={kind === 'verify' ? 'seal' : 'lock'} color={p.onTintSoft} />
          </View>
          <Text display size={22}>
            {t.title}
          </Text>
          <Text size={15} tone="label2">
            {t.body}
          </Text>
        </View>
      </Card>
      <View style={{ paddingHorizontal: 16, gap: 10, marginTop: 16 }}>
        {kind === 'plan' ? <Key label={dx.gate.plan.cta} trailing="next" onPress={() => router.push('/doctor/subscription')} /> : null}
        <Key variant="plain" label={dx.gate.account} onPress={() => router.push('/account')} />
      </View>
    </Desk>
  );
}
