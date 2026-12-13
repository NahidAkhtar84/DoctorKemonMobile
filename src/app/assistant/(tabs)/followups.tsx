import { useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { queueContext } from '@/api/scheduling';
import { FollowUpList } from '@/components/FollowUpList';
import { usePalette } from '@/theme';
import { Desk, HomeHeader, QueueHeaderSub } from '@/ui';

/** Follow-ups due today and coming up, for the assistant to book onto the list. */
export default function AssistantFollowUps() {
  const p = usePalette();
  const qc = useQueryClient();
  const ctx = useQuery({ queryKey: ['queue-context'], queryFn: queueContext });
  const [chamberId, setChamberId] = useState<string | null>(null);
  const chamber = ctx.data?.chambers.find((c) => c.id === (chamberId ?? ctx.data?.default_chamber_id)) ?? null;

  return (
    <Desk>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 24 }}
        refreshControl={<RefreshControl refreshing={false} onRefresh={() => void qc.invalidateQueries({ queryKey: ['follow-ups'] })} tintColor={p.tint} />}
      >
        <HomeHeader
          title="ফলো-আপ"
          sub={ctx.data ? <QueueHeaderSub chamber={chamber} chambers={ctx.data.chambers} date={null} onPick={setChamberId} pickTitle="চেম্বার বেছে নিন" /> : undefined}
        />
        {chamber && ctx.data ? <FollowUpList chamberId={chamber.id} today={ctx.data.today} /> : <ActivityIndicator color={p.tint} style={{ marginTop: 30 }} />}
      </ScrollView>
    </Desk>
  );
}
