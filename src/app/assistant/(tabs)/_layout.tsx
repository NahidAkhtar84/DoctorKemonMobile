import { Tabs } from 'expo-router/js-tabs';

import { TabBar, type TabMeta } from '@/ui';

const TABS: TabMeta = {
  index: { label: 'সিরিয়াল', icon: 'ticket' },
  followups: { label: 'ফলো-আপ', icon: 'repeat' },
  history: { label: 'হিস্ট্রি', icon: 'history' },
  account: { label: 'অ্যাকাউন্ট', icon: 'user' },
};

/** The assistant's desk: today's serials, follow-ups to book, past days, account. */
export default function AssistantTabs() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} tabs={TABS} />}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="followups" />
      <Tabs.Screen name="history" />
      <Tabs.Screen name="account" />
    </Tabs>
  );
}
