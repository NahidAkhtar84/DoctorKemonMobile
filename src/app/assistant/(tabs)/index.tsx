import { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, RefreshControl, ScrollView, View } from 'react-native';

import { OfflineError } from '@/api/client';
import { cancelAppointment, type Appointment } from '@/api/scheduling';
import { AddPatientSheet } from '@/components/AddPatientSheet';
import { AppointmentSheet } from '@/components/AppointmentSheet';
import { ChamberSettingsSheet } from '@/components/ChamberSettingsSheet';
import { DayStepper } from '@/components/DayStepper';
import { MetricsStrip } from '@/components/MetricsStrip';
import { bnDigits, taka } from '@/i18n/format';
import { assistant as t } from '@/i18n/strings';
import { useQueue } from '@/state/queue';
import { usePalette } from '@/theme';
import {
  Card,
  Chip,
  Icon,
  Desk,
  Empty,
  Groove,
  HeaderIcon,
  HomeHeader,
  Key,
  QueueHeaderSub,
  Row,
  SerialBadge,
  SnackbarHost,
  Text,
  TokenBoard,
  useSnack,
} from '@/ui';

type Seg = 'arrived' | 'booked' | 'done';

const yesterday = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
};

export default function AssistantQueue() {
  const p = usePalette();
  const show = useSnack((s) => s.show);
  const q = useQueue();
  const { serving, waiting, booked, done } = q.sections;
  const [seg, setSeg] = useState<Seg>('arrived');
  const [adding, setAdding] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const opened = openId ? ((q.day.data ?? []).find((a) => a.id === openId) ?? null) : null;
  const isToday = !!q.date && q.date === q.today;
  const canAdd = !q.isPast;
  const ios = Platform.OS === 'ios';
  const nextSerial = Math.max(0, ...(q.day.data ?? []).map((a) => a.serial_number)) + 1;

  function onAdded(a: Appointment) {
    const s = bnDigits(a.serial_number);
    q.day.refetch();
    setSeg('booked');
    show({
      message: t.add.snack(a.patient_name, s),
      actionLabel: t.undo,
      onAction: () =>
        cancelAppointment(a.id)
          .then(() => {
            q.day.refetch();
            show({ message: t.add.snackCancelled(s) });
          })
          .catch(err),
    });
  }

  const err = (e: Error) => show({ message: e instanceof OfflineError ? t.offline : e.message });

  const meta = (a: Appointment) =>
    [
      a.patient_gender === 'F' ? t.female : a.patient_gender === 'M' ? t.male : null,
      a.patient_age != null ? t.years(bnDigits(a.patient_age)) : null,
      a.is_returning ? t.followUp : t.newPatient,
    ]
      .filter(Boolean)
      .join(' · ');

  function toggleFee(a: Appointment) {
    const paid = !a.fees_paid;
    const s = bnDigits(a.serial_number);
    q.patch.mutate(
      { id: a.id, change: { fees_paid: paid } },
      {
        onSuccess: () =>
          show({
            message: paid ? t.snackFeePaid(s, a.fee_amount ? taka(a.fee_amount, 'bn') : '') : t.snackFeeDue(s),
            actionLabel: t.undo,
            onAction: () => q.patch.mutate({ id: a.id, change: { fees_paid: !paid } }),
          }),
        onError: err,
      },
    );
  }

  function markArrived(a: Appointment) {
    q.patch.mutate(
      { id: a.id, change: { status: 'ATTENDED' } },
      {
        onSuccess: () =>
          show({
            message: t.snackArrived(bnDigits(a.serial_number), a.patient_name),
            actionLabel: t.undo,
            onAction: () => q.patch.mutate({ id: a.id, change: { status: 'SCHEDULED' } }),
          }),
        onError: err,
      },
    );
  }

  function onNext() {
    q.next.mutate(undefined, {
      onSuccess: (res) => {
        if (res.now)
          show({
            message: t.snackCalled(bnDigits(res.now.serial_number), res.now.patient_name),
            actionLabel: t.undo,
            onAction: () => q.undoNext(res),
          });
      },
      onError: err,
    });
  }

  const header = (
    <HomeHeader
      title={t.title}
      actions={
        <>
          {ios && q.chamber && canAdd ? <HeaderIcon name="plus" label={t.add.open} onPress={() => setAdding(true)} /> : null}
          <HeaderIcon name="sliders" label="চেম্বারের সেটিংস" onPress={() => setSettingsOpen(true)} />
        </>
      }
      sub={<QueueHeaderSub chamber={q.chamber} chambers={q.chambers} date={null} onPick={q.setChamberId} pickTitle="চেম্বার বেছে নিন" />}
    />
  );

  if (q.ctx.isLoading)
    return (
      <Desk>
        {header}
        <ActivityIndicator style={{ marginTop: 40 }} color={p.tint} />
      </Desk>
    );
  if (!q.chamber)
    return (
      <Desk>
        {header}
        <Card style={{ marginTop: 12 }}>
          <Empty>{t.noChamber}</Empty>
        </Card>
      </Desk>
    );

  const arrivedList = serving ? [serving, ...waiting] : waiting;
  const list = seg === 'arrived' ? arrivedList : seg === 'booked' ? booked : done;
  const counts: Record<Seg, number> = {
    arrived: arrivedList.length,
    booked: booked.length,
    done: done.length,
  };
  const hint = seg === 'arrived' ? t.hintArrived : seg === 'booked' ? t.hintBooked : t.hintDone;
  const empty = seg === 'arrived' ? t.emptyArrived : seg === 'booked' ? (q.sections.total ? t.emptyBooked : t.noBookings) : t.emptyDone;

  return (
    <Desk>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 96 }}
        refreshControl={<RefreshControl refreshing={q.day.isRefetching} onRefresh={q.refresh} tintColor={p.tint} />}
      >
        {header}
        {q.date && q.today ? (
          <DayStepper date={q.date} today={q.today} onChange={q.setDate} visitingDays={q.chamber.visiting_days} pastDays={1} />
        ) : null}
        <MetricsStrip m={q.metrics.data} />

        {isToday ? (
        <Card style={{ marginTop: 12 }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              padding: 12,
              paddingRight: 10,
            }}
          >
            <TokenBoard
              small
              value={serving ? bnDigits(serving.serial_number) : '—'}
              caption={t.now}
              accessibilityLabel={`${t.nowServing} ${serving ? bnDigits(serving.serial_number) + ' নম্বর' : t.nobody}`}
            />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text size={13} tone="label2">
                {t.nowServing}
              </Text>
              <Text size={16} weight="semibold" numberOfLines={1}>
                {serving ? serving.patient_name : t.nobody}
              </Text>
            </View>
          </View>
          <View style={{ paddingHorizontal: 12, paddingBottom: 12 }}>
            <Key
              label={t.callNext}
              trailing="next"
              onPress={onNext}
              busy={q.next.isPending}
              disabled={!waiting.length && !serving}
              style={{ height: 48 }}
            />
          </View>
        </Card>
        ) : null}

        <View
          accessibilityRole="tablist"
          style={{
            flexDirection: 'row',
            marginHorizontal: 16,
            marginTop: 16,
            borderRadius: 20,
            borderWidth: 1,
            borderColor: p.sep,
            overflow: 'hidden',
          }}
        >
          {(
            [
              ['arrived', t.segArrived],
              ['booked', t.segBooked],
              ['done', t.segDone],
            ] as const
          ).map(([k, l], i) => {
            const on = seg === k;
            return (
              <Pressable
                key={k}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                onPress={() => setSeg(k)}
                style={{
                  flex: 1,
                  height: 42,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  backgroundColor: on ? p.tintSoft : 'transparent',
                  borderLeftWidth: i ? 1 : 0,
                  borderLeftColor: p.sep,
                  boxShadow: on ? p.shadow.well : undefined,
                }}
              >
                <Text size={14} weight={on ? 'semibold' : 'medium'} color={on ? p.onTintSoft : p.label}>
                  {l}
                </Text>
                <View
                  style={{
                    minWidth: 20,
                    height: 20,
                    borderRadius: 10,
                    paddingHorizontal: 6,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: on ? p.tint : p.surface2,
                  }}
                >
                  <Text size={11.5} weight="bold" color={on ? p.onTint : p.label2} style={{ lineHeight: 16 }}>
                    {bnDigits(counts[k])}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        <Text size={13} tone="label2" style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 8 }}>
          {hint}
        </Text>

        <Card>
          {list.length ? (
            list.map((a, i) => (
              <View key={a.id}>
                {i ? <Groove /> : null}
                <Row
                  leading={
                    <SerialBadge
                      value={bnDigits(a.serial_number)}
                      state={
                        seg === 'arrived' && a.id !== serving?.id ? 'arrived' : seg === 'done' || a.id === serving?.id ? 'done' : 'booked'
                      }
                    />
                  }
                  title={a.patient_name}
                  meta={meta(a)}
                  onPress={() => setOpenId(a.id)}
                  trailing={
                    seg === 'booked' ? (
                      <Chip tone="tint" label={t.markArrived} onPress={() => markArrived(a)} />
                    ) : a.id === serving?.id ? (
                      <Chip tone="tint" label={t.withDoctor} />
                    ) : seg === 'done' ? undefined : a.fees_paid ? (
                      <Chip tone="ok" check label={t.feePaid} onPress={() => toggleFee(a)} />
                    ) : (
                      <Chip tone="warn" label={t.feeDue} onPress={() => toggleFee(a)} />
                    )
                  }
                />
              </View>
            ))
          ) : (
            <Empty>{empty}</Empty>
          )}
        </Card>
      </ScrollView>
      {!ios && canAdd ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.add.open}
          onPress={() => setAdding(true)}
          style={({ pressed }) => ({
            position: 'absolute',
            right: 16,
            bottom: 16,
            height: 56,
            borderRadius: 18,
            paddingHorizontal: 18,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            backgroundColor: p.tintSoft,
            boxShadow: pressed ? p.shadow.well : `${p.shadow.lift}, ${p.hl}`,
          })}
        >
          <Icon name="plus" size={22} color={p.onTintSoft} />
          <Text size={15} weight="semibold" color={p.onTintSoft}>
            {t.add.open}
          </Text>
        </Pressable>
      ) : null}
      {q.date ? (
        <AddPatientSheet
          visible={adding}
          onClose={() => setAdding(false)}
          chamberId={q.chamber.id}
          date={q.date}
          nextSerial={nextSerial}
          onAdded={onAdded}
        />
      ) : null}
      <AppointmentSheet
        appointment={opened}
        onClose={() => setOpenId(null)}
        role="assistant"
        settings={q.settings.data}
        readOnly={!!q.date && !!q.today && q.date < q.today && q.date !== yesterday(q.today)}
        onPatch={(id, change) => q.patch.mutateAsync({ id, change })}
        onChanged={q.refresh}
      />
      <ChamberSettingsSheet chamberId={q.chamber.id} visible={settingsOpen} onClose={() => setSettingsOpen(false)} role="assistant" />
      <SnackbarHost bottom={ios || !canAdd ? 0 : 72} />
    </Desk>
  );
}
