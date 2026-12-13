import { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { OfflineError } from '@/api/client';
import { bookFollowUpFor, chamberFollowUps, updateAppointment, type Appointment } from '@/api/scheduling';
import { useDesk } from '@/i18n/desk';
import { dayLabel, num } from '@/i18n/format';
import { useLang, usePalette } from '@/theme';
import { ask, Card, Chip, Empty, Groove, Icon, Row, SectionHead, SmallKey, useSnack } from '@/ui';

/**
 * A chamber's follow-ups, as on the web desk: the ones due today (with how
 * many already took a serial) and the queue of upcoming ones. Book puts the
 * patient on the follow-up day's list; Remove clears the follow-up.
 */
export function FollowUpList({ chamberId, today, readOnly, onOpen }: { chamberId: string; today: string; readOnly?: boolean; onOpen?: (a: Appointment) => void }) {
  const p = usePalette();
  const t = useDesk();
  const lang = useLang();
  const qc = useQueryClient();
  const snack = useSnack((s) => s.show);
  const [busy, setBusy] = useState<string | null>(null);

  const due = useQuery({ queryKey: ['follow-ups', chamberId, 'due', today], queryFn: () => chamberFollowUps(chamberId, { date: today, includeBooked: true }) });
  const queue = useQuery({ queryKey: ['follow-ups', chamberId, 'queue'], queryFn: () => chamberFollowUps(chamberId) });

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ['follow-ups'] });
    void qc.invalidateQueries({ queryKey: ['day'] });
    void qc.invalidateQueries({ queryKey: ['day-metrics'] });
  };

  const fail = (e: unknown) => ask(e instanceof OfflineError ? t.offline : e instanceof Error ? e.message : t.failed);

  async function book(a: Appointment) {
    setBusy(a.id);
    try {
      await bookFollowUpFor(a.id);
      snack({ message: t.bookedSnack(a.patient_name) });
      refresh();
    } catch (e) {
      fail(e);
    } finally {
      setBusy(null);
    }
  }

  function remove(a: Appointment) {
    ask(t.removeFollowUpQ, a.patient_name, [
      {
        label: t.removeFollowUp,
        style: 'destructive',
        onPress: async () => {
          try {
            await updateAppointment(a.id, { follow_up_date: null });
            refresh();
          } catch (e) {
            fail(e);
          }
        },
      },
      { label: t.cancel, style: 'cancel' },
    ]);
  }

  const dueList = due.data ?? [];
  const bookedCount = dueList.filter((a) => a.follow_up_status === 'booked').length;
  const upcoming = (queue.data ?? []).filter((a) => !dueList.some((d) => d.id === a.id));

  const item = (a: Appointment, showDue: boolean) => {
    const booked = a.follow_up_status === 'booked';
    return (
      <Row
        key={a.id}
        title={a.patient_name}
        meta={[showDue && a.follow_up_date ? t.due(dayLabel(a.follow_up_date, lang)) : null, t.original(dayLabel(a.appointment_date, lang))].filter(Boolean).join(' · ')}
        onPress={onOpen ? () => onOpen(a) : undefined}
        trailing={
          booked ? (
            <Chip tone="ok" check label={t.booked} />
          ) : readOnly ? null : busy === a.id ? (
            <ActivityIndicator color={p.tint} />
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${t.removeFollowUp} · ${a.patient_name}`}
                onPress={() => remove(a)}
                hitSlop={4}
                style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', boxShadow: pressed ? p.shadow.well : undefined })}
              >
                <Icon name="trash" size={18} color={p.label3} />
              </Pressable>
              <SmallKey label={t.book} onPress={() => book(a)} />
            </View>
          )
        }
      />
    );
  };

  if (due.isLoading || queue.isLoading) return <ActivityIndicator color={p.tint} style={{ marginTop: 40 }} />;

  return (
    <View>
      {dueList.length ? (
        <>
          <SectionHead title={t.dueToday(num(bookedCount, lang), num(dueList.length, lang))} />
          <Card style={{ marginHorizontal: 16 }}>
            {dueList.map((a, i) => (
              <View key={a.id}>
                {i ? <Groove /> : null}
                {item(a, false)}
              </View>
            ))}
          </Card>
        </>
      ) : null}
      <SectionHead title={`${t.followUp} · ${num(upcoming.length, lang)}`} />
      <Card style={{ marginHorizontal: 16 }}>
        {upcoming.length ? (
          upcoming.map((a, i) => (
            <View key={a.id}>
              {i ? <Groove /> : null}
              {item(a, true)}
            </View>
          ))
        ) : (
          <Empty>{t.noFollowUps}</Empty>
        )}
      </Card>
    </View>
  );
}
