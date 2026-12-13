import { useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { doctorHistory, queueContext, updateAppointment, type Appointment } from '@/api/scheduling';
import { AppointmentSheet } from '@/components/AppointmentSheet';
import { HistoryView } from '@/components/HistoryView';
import { Screen } from '@/components/Screen';
import { dx } from '@/i18n/doctorApp';
import { usePalette } from '@/theme';

/** Every appointment across the doctor's chambers, with the day graph. */
export default function DoctorHistory() {
  const p = usePalette();
  const router = useRouter();
  const qc = useQueryClient();
  const ctx = useQuery({ queryKey: ['queue-context'], queryFn: queueContext });
  const [open, setOpen] = useState<Appointment | null>(null);

  return (
    <Screen title={dx.insights.open.history} onRefresh={() => void qc.invalidateQueries({ queryKey: ['history'] })}>
      {ctx.data ? (
        <HistoryView scope="doctor" today={ctx.data.today} load={(q) => doctorHistory(q)} onOpen={setOpen} />
      ) : (
        <ActivityIndicator color={p.tint} style={{ marginTop: 30 }} />
      )}
      <AppointmentSheet
        appointment={open}
        onClose={() => setOpen(null)}
        role="doctor"
        onPatch={async (id, change) => {
          const saved = await updateAppointment(id, change);
          setOpen(saved);
          return saved;
        }}
        onChanged={() => void qc.invalidateQueries({ queryKey: ['history'] })}
        onOpenHistory={(a) => {
          setOpen(null);
          router.push({ pathname: '/doctor/patient', params: { phone: a.patient_phone, name: a.patient_name } });
        }}
      />
    </Screen>
  );
}
