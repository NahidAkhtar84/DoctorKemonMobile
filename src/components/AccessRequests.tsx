import { View } from 'react-native';
import { useQuery } from '@tanstack/react-query';

import { decideHistoryAccess, historyAccessRequests, type AccessRequest } from '@/api/scheduling';
import { ask, Card, Chip, Groove, SectionHead, Text } from '@/ui';

const STATUS: Record<AccessRequest['status'], string> = { PENDING: 'অনুমতি চাইছেন', APPROVED: 'দেখতে পারছেন', DECLINED: 'না করেছেন', REVOKED: 'বন্ধ করেছেন' };

/**
 * Doctors who asked to see the patient's visits with other doctors. The
 * patient allows, refuses, or later stops it; nothing shows when no one asked.
 */
export function AccessRequests() {
  const q = useQuery({ queryKey: ['history-access'], queryFn: historyAccessRequests });
  const list = q.data ?? [];
  if (!list.length) return null;

  async function decide(r: AccessRequest, action: 'approve' | 'decline' | 'revoke') {
    try {
      await decideHistoryAccess(r.id, action);
      await q.refetch();
    } catch (e) {
      ask(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <View>
      <SectionHead title="কোন ডাক্তার আপনার আগের ভিজিট দেখতে পারবেন" />
      <Card>
        {list.map((r, i) => (
          <View key={r.id}>
            {i ? <Groove inset={16} /> : null}
            <View style={{ padding: 14, gap: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text size={15.5} weight="semibold" style={{ flex: 1 }} numberOfLines={1}>
                  {r.doctor_name}
                </Text>
                <Chip tone={r.status === 'APPROVED' ? 'ok' : r.status === 'PENDING' ? 'warn' : 'plain'} label={STATUS[r.status]} />
              </View>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {r.status !== 'APPROVED' ? <Chip tone="tint" label="দেখতে দিন" onPress={() => decide(r, 'approve')} /> : null}
                {r.status === 'PENDING' ? <Chip label="না" onPress={() => decide(r, 'decline')} /> : null}
                {r.status === 'APPROVED' ? (
                  <Chip
                    tone="danger"
                    label="বন্ধ করুন"
                    onPress={() =>
                      ask(`${r.doctor_name} আর আপনার আগের ভিজিট দেখতে পারবেন না।`, undefined, [
                        { label: 'বন্ধ করুন', style: 'destructive', onPress: () => decide(r, 'revoke') },
                        { label: 'বাদ দিন', style: 'cancel' },
                      ])
                    }
                  />
                ) : null}
              </View>
            </View>
          </View>
        ))}
      </Card>
    </View>
  );
}
