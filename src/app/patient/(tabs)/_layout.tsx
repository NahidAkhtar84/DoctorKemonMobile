import { Tabs } from 'expo-router/js-tabs';

import { TabBar, type TabMeta } from '@/ui';

const TABS: TabMeta = {
  index: { label: 'হোম', icon: 'home' },
  appointments: { label: 'সিরিয়াল', icon: 'ticket' },
  visits: { label: 'হিস্ট্রি', icon: 'history' },
  profile: { label: 'প্রোফাইল', icon: 'user' },
};

/** The patient's four tabs: find a doctor, my serials, my visit history, profile. */
export default function PatientTabs() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} tabs={TABS} />}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="appointments" />
      <Tabs.Screen name="visits" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
