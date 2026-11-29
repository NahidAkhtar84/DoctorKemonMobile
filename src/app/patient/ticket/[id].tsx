import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';

import { patientAppointments, patientQueue } from '@/api/scheduling';
import { clearSerialFromLockScreen, isSerialOnLockScreen, lockScreenSupported, showSerialOnLockScreen } from '@/native/serialNotification';
import { bnDigits, clock, dayLabel, parseDay, relativeDayBn, todayISO } from '@/i18n/format';
import { patient as t } from '@/i18n/strings';
import { usePalette } from '@/theme';
import { BackHeader, Desk, Empty, Icon, InkSerial, Slip, Text, type IconName } from '@/ui';

export default function Ticket() {
  const p = usePalette();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const upcoming = useQuery({ queryKey: ['patient-upcoming'], queryFn: () => patientAppointments('upcoming', 1) });
  const a = upcoming.data?.results.find((x) => x.id === id);
  const isToday = a?.appointment_date === todayISO();
  const q = useQuery({ queryKey: ['queue', id], queryFn: () => patientQueue(id), enabled: !!a && isToday, refetchInterval: 15_000 });

  const state = q.data?.state ?? (a?.status === 'CANCELLED' ? 'cancelled' : 'waiting');
  const [pinned, setPinned] = useState(false);

  useEffect(() => {
    if (id) isSerialOnLockScreen(id).then(setPinned);
  }, [id]);

  // Keep the pinned lock-screen serial in step with the queue; drop it once the visit is over.
  const lockLine =
    state === 'your_turn'
      ? t.yourTurn
      : q.data?.now_serving
        ? t.nowServingLine(bnDigits(q.data.now_serving), bnDigits(q.data.ahead))
        : t.notStarted;
  useEffect(() => {
    if (!pinned || !a) return;
    if (state === 'done' || state === 'cancelled') {
      // The visit is over: take it off the lock screen (the action hides itself for these states).
      clearSerialFromLockScreen(a.id);
      return;
    }
    showSerialOnLockScreen(a.id, `${t.serial} ${bnDigits(a.serial_number)} · ${a.doctor_name ?? ''}`, lockLine);
  }, [pinned, a, state, lockLine]);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/patient'));

  if (!a) {
    return (
      <Desk>
        <BackHeader title={t.myTicket} onBack={back} backLabel={t.back} />
        {upcoming.isLoading ? <ActivityIndicator style={{ marginTop: 40 }} color={p.tint} /> : <Empty>{t.cancelled}</Empty>}
      </Desk>
    );
  }

  const time = [clock(a.appointment_time, 'bn'), a.appointment_time_to ? clock(a.appointment_time_to, 'bn') : null].filter(Boolean).join(' – ');
  const followDays = a.follow_up_date ? Math.round((parseDay(a.follow_up_date).getTime() - parseDay(todayISO()).getTime()) / 86400000) : null;

  const live =
    state === 'your_turn' ? (
      <>
        <Text size={13.5} weight="semibold" tone="tint">
          {t.calling}
        </Text>
        <Text display size={22} style={{ marginTop: 4 }}>
          {t.yourTurn}
        </Text>
        <Text size={14} tone="label2">
          {t.goIn}
        </Text>
      </>
    ) : state === 'done' ? (
      <>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Icon name="check" size={14} color={p.ok} />
          <Text size={13.5} weight="semibold" tone="ok">
            {t.visitDone}
          </Text>
        </View>
        {followDays && followDays > 0 ? (
          <>
            <Text size={15} weight="semibold" style={{ marginTop: 6 }}>
              {t.followUpIn(bnDigits(followDays))}
            </Text>
            <Text size={14} tone="label2">
              {t.dayBeforeSms}
            </Text>
          </>
        ) : null}
      </>
    ) : state === 'cancelled' ? (
      <Text size={15} weight="semibold" tone="danger">
        {t.cancelled}
      </Text>
    ) : isToday && q.data ? (
      <>
        <Text size={13.5} weight="semibold" tone="label2">
          {t.nowServing}
        </Text>
        <Text display size={24} style={{ marginTop: 2 }}>
          {q.data.now_serving ? t.nowValue(bnDigits(q.data.now_serving)) : '—'}
        </Text>
        <Text size={14.5} weight="medium" style={{ marginTop: 2 }}>
          {q.data.now_serving ? t.ahead(bnDigits(q.data.ahead)) : t.notStarted}
        </Text>
      </>
    ) : (
      <Text size={14.5} tone="label2">
        {dayLabel(a.appointment_date, 'bn')}
      </Text>
    );

  return (
    <Desk>
      <BackHeader title={t.myTicket} onBack={back} backLabel={t.back} />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <Slip
          glow={state === 'your_turn'}
          top={
            <>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Icon name="today" size={16} color={p.label2} />
                <Text size={13.5} tone="label2" style={{ flexShrink: 1 }}>
                  {[`${relativeDayBn(a.appointment_date)}, ${dayLabel(a.appointment_date, 'bn')}`, time].filter(Boolean).join(' · ')}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                <Text display size={21}>
                  {a.doctor_name}
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, borderWidth: 1.5, borderColor: p.ok, borderRadius: 6, paddingHorizontal: 6, transform: [{ rotate: '-3deg' }] }}>
                  <Icon name="check" size={12} color={p.ok} strokeWidth={2.6} />
                  <Text size={12} weight="bold" tone="ok">
                    {t.confirmed}
                  </Text>
                </View>
              </View>
              <Text size={14} tone="label2" style={{ marginTop: 2 }}>
                {[a.chamber_name, a.chamber_address].filter(Boolean).join(' · ')}
              </Text>
            </>
          }
          bottom={
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ alignItems: 'center', paddingRight: 16, marginRight: 16, borderRightWidth: 1, borderRightColor: p.sep }}>
                <Text size={13} weight="semibold" tone="label2">
                  {t.yourSerial}
                </Text>
                <InkSerial value={bnDigits(a.serial_number)} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }} accessibilityLiveRegion="polite">
                {live}
              </View>
            </View>
          }
          footer={
            state === 'your_turn' ? (
              <View style={{ marginHorizontal: 18, marginBottom: 16, padding: 12, borderRadius: 12, backgroundColor: p.tintSoft, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Icon name="bell" size={18} color={p.onTintSoft} />
                <Text size={15} weight="semibold" color={p.onTintSoft}>
                  {t.doctorCalling}
                </Text>
              </View>
            ) : undefined
          }
        />

        <View style={{ flexDirection: 'row', gap: 10, marginHorizontal: 16, marginTop: 18 }}>
          {lockScreenSupported && isToday && (state === 'waiting' || state === 'your_turn') ? (
            <Action
              icon="lock"
              label={pinned ? t.lockOff : t.lockOn}
              onPress={async () => {
                if (pinned) {
                  await clearSerialFromLockScreen(a.id);
                  setPinned(false);
                } else {
                  setPinned(await showSerialOnLockScreen(a.id, `${t.serial} ${bnDigits(a.serial_number)} · ${a.doctor_name ?? ''}`, lockLine));
                }
              }}
            />
          ) : null}
          {a.chamber_address ? (
            <Action
              icon="pin"
              label="ম্যাপে দেখুন"
              onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([a.chamber_name, a.chamber_address].join(', '))}`)}
            />
          ) : null}
        </View>

        <Text size={13} tone="label2" style={{ paddingHorizontal: 20, paddingTop: 14 }}>
          {t.deskNote} {t.pushNote}
        </Text>
      </ScrollView>
    </Desk>
  );
}

function Action({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 64,
        borderRadius: 14,
        backgroundColor: p.surface,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        boxShadow: pressed ? p.shadow.well : p.shadow.liftSm,
      })}
    >
      <Icon name={icon} size={20} color={p.tint} />
      <Text size={13} weight="semibold" tone="tint">
        {label}
      </Text>
    </Pressable>
  );
}
