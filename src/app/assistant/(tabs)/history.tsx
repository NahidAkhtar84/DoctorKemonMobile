import { useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { chamberHistory, queueContext, updateAppointment, type Appointment } from '@/api/scheduling';
import { AppointmentSheet } from '@/components/AppointmentSheet';
import { addDays } from '@/components/DayStepper';
import { HistoryView } from '@/components/HistoryView';
import { usePalette } from '@/theme';
import { Desk, HomeHeader, QueueHeaderSub } from '@/ui';

/** Past serials of one chamber. Days before yesterday open read-only. */
export default function AssistantHistory() {
  const p = usePalette();
  const qc = useQueryClient();
  const ctx = useQuery({ queryKey: ['queue-context'], queryFn: queueContext });
  const [chamberId, setChamberId] = useState<string | null>(null);
  const chamber = ctx.data?.chambers.find((c) => c.id === (chamberId ?? ctx.data?.default_chamber_id)) ?? null;
  const [open, setOpen] = useState<Appointment | null>(null);
  const today = ctx.data?.today;

  return (
    <Desk>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 24 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={false} onRefresh={() => void qc.invalidateQueries({ queryKey: ['history'] })} tintColor={p.tint} />}
      >
        <HomeHeader
          title="হিস্ট্রি"
          sub={ctx.data ? <QueueHeaderSub chamber={chamber} chambers={ctx.data.chambers} date={null} onPick={setChamberId} pickTitle="চেম্বার বেছে নিন" /> : undefined}
        />
        {chamber && today ? (
          <HistoryView scope={`chamber-${chamber.id}`} today={today} load={(q) => chamberHistory(chamber.id, q)} onOpen={setOpen} />
        ) : (
          <ActivityIndicator color={p.tint} style={{ marginTop: 30 }} />
        )}
      </ScrollView>
      <AppointmentSheet
        appointment={open}
        onClose={() => setOpen(null)}
        role="assistant"
        readOnly={!!open && !!today && open.appointment_date < addDays(today, -1)}
        onPatch={async (id, change) => {
          const saved = await updateAppointment(id, change);
          setOpen(saved);
          return saved;
        }}
        onChanged={() => void qc.invalidateQueries({ queryKey: ['history'] })}
      />
    </Desk>
  );
}
