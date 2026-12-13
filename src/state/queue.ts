import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  callNext,
  chamberSettings,
  dayAppointments,
  dayMetrics,
  queueContext,
  sections,
  updateAppointment,
  type Appointment,
} from '@/api/scheduling';

/**
 * Today's queue for the doctor or the assistant: resolves the default
 * chamber-day from queue-context, polls the day's list, and exposes the
 * queue actions with optimistic updates (so a tap reacts at once on patchy
 * data and rolls back if the server refuses).
 */
export function useQueue() {
  const qc = useQueryClient();
  const ctx = useQuery({ queryKey: ['queue-context'], queryFn: queueContext });
  const [chamberId, setChamberId] = useState<string | null>(null);
  const [pickedDate, setDate] = useState<string | null>(null);

  const chamber = chamberId ?? ctx.data?.default_chamber_id ?? null;
  const date = pickedDate ?? ctx.data?.default_date ?? null;
  /** The server's business date (not the phone's clock). */
  const today = ctx.data?.today ?? null;
  const key = ['day', chamber, date] as const;
  const metricsKey = ['day-metrics', chamber, date] as const;

  const day = useQuery({
    queryKey: key,
    queryFn: () => dayAppointments(chamber!, date!),
    enabled: !!chamber && !!date,
    refetchInterval: 15_000,
  });

  const s = useMemo(() => sections(day.data ?? []), [day.data]);

  const metrics = useQuery({
    queryKey: metricsKey,
    queryFn: () => dayMetrics(chamber!, date!),
    enabled: !!chamber && !!date,
    refetchInterval: 30_000,
  });
  const settings = useQuery({ queryKey: ['chamber-settings', chamber], queryFn: () => chamberSettings(chamber!), enabled: !!chamber, staleTime: 60_000 });

  /** Refresh everything that depends on the day's list. */
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: key });
    void qc.invalidateQueries({ queryKey: metricsKey });
    void qc.invalidateQueries({ queryKey: ['follow-ups'] });
  };

  const patch = useMutation({
    mutationFn: ({ id, change }: { id: string; change: Partial<Appointment> }) => updateAppointment(id, change),
    onMutate: async ({ id, change }) => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<Appointment[]>(key);
      qc.setQueryData<Appointment[]>(key, (list) => list?.map((a) => (a.id === id ? { ...a, ...change } : a)));
      return { prev };
    },
    onError: (_e, _v, c) => c?.prev && qc.setQueryData(key, c.prev),
    onSettled: refresh,
  });

  const next = useMutation({
    mutationFn: () => callNext(chamber!, date!),
    onSuccess: (res) => {
      qc.setQueryData<Appointment[]>(key, (list) =>
        list?.map((a) => (a.id === res.now?.id ? res.now : a.id === res.finished?.id ? res.finished : a)),
      );
    },
    onSettled: refresh,
  });

  /** Undo a call-next: the called patient goes back to waiting, the finished one back to being seen. */
  async function undoNext(res: { finished: Appointment | null; now: Appointment | null }) {
    if (res.now) await updateAppointment(res.now.id, { called_at: null });
    if (res.finished) await updateAppointment(res.finished.id, { status: 'ATTENDED' });
    refresh();
  }

  const current = ctx.data?.chambers.find((c) => c.id === chamber) ?? null;

  return {
    ctx,
    day,
    metrics,
    settings,
    sections: s,
    chamber: current,
    chambers: ctx.data?.chambers ?? [],
    setChamberId,
    date,
    setDate,
    today,
    /** Days before this are read-only (assistants may still edit yesterday). */
    isPast: !!date && !!today && date < today,
    patch,
    next,
    undoNext,
    refresh,
  };
}
