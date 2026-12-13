import { useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';

import { OfflineError } from '@/api/client';
import { attachAppointmentRx, type Appointment } from '@/api/scheduling';
import { AddPatientSheet } from '@/components/AddPatientSheet';
import { AppointmentSheet } from '@/components/AppointmentSheet';
import { ChamberSettingsSheet } from '@/components/ChamberSettingsSheet';
import { RemarksSheet } from '@/components/ChamberTeamSheets';
import { DayStepper } from '@/components/DayStepper';
import { MetricsStrip } from '@/components/MetricsStrip';
import { SetFollowUpSheet } from '@/components/SetFollowUpSheet';
import { dx } from '@/i18n/doctorApp';
import { capturePrescription, choosePhotoSource, PermissionDenied } from '@/native/prescriptionPhoto';
import { doctor as t } from '@/i18n/strings';
import { dayLabel } from '@/i18n/format';
import { useQueue } from '@/state/queue';
import { usePalette } from '@/theme';
import {
  Card,
  Chip,
  Desk,
  Empty,
  Groove,
  HeaderIcon,
  HomeHeader,
  Key,
  QueueHeaderSub,
  Row,
  SectionHead,
  SerialBadge,
  SnackbarHost,
  Text,
  TokenBoard,
  useSnack,
  ask,
} from '@/ui';

const BAR = 64 + 12;

export default function DoctorToday() {
  const p = usePalette();
  const router = useRouter();
  const show = useSnack((s) => s.show);
  const q = useQueue();
  const { serving, waiting, booked, done, total } = q.sections;
  const [doneOpen, setDoneOpen] = useState(false);
  const nextUp = waiting[0];
  const [followUpFor, setFollowUpFor] = useState<Appointment | null>(null);
  const [rxBusy, setRxBusy] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [sheet, setSheet] = useState<'settings' | 'remarks' | 'add' | null>(null);
  const opened = openId ? ((q.day.data ?? []).find((a) => a.id === openId) ?? null) : null;
  const isToday = !!q.date && q.date === q.today;
  /** The Next key only docks when it has a job: someone to call, or someone to finish. */
  const dock = isToday && (!!nextUp || !!serving);

  const openHistory = (a: Appointment) => router.push({ pathname: '/doctor/patient', params: { phone: a.patient_phone, name: a.patient_name } });

  async function addRx(a: Appointment) {
    const source = await choosePhotoSource({ title: t.addRx, camera: t.rxCamera, library: t.rxLibrary, cancel: t.cancel });
    if (!source) return;
    setRxBusy(true);
    try {
      const fileId = await capturePrescription(source);
      if (!fileId) return;
      await attachAppointmentRx(a.id, [fileId]);
      void q.day.refetch();
      show({ message: t.rxAdded(a.patient_name) });
    } catch (e) {
      ask(e instanceof PermissionDenied ? t.permission : e instanceof OfflineError ? t.offline : t.rxFailed);
    } finally {
      setRxBusy(false);
    }
  }

  function setFollowUp(a: Appointment, date: string | null) {
    q.patch.mutate(
      { id: a.id, change: { follow_up_date: date } },
      {
        onSuccess: () => show({ message: date ? t.followUpSheet.snack(a.patient_name, dayLabel(date, 'en')) : t.followUpSheet.removed(a.patient_name) }),
        onError: (e) => show({ message: e instanceof OfflineError ? t.offline : e.message }),
      },
    );
  }

  const meta = (a: Appointment) =>
    [a.patient_gender === 'F' ? 'F' : a.patient_gender === 'M' ? 'M' : null, a.patient_age, a.is_returning ? t.followUp : 'New']
      .filter((x) => x !== null && x !== undefined)
      .join(' · ');

  const feeChip = (a: Appointment) => (a.fees_paid ? <Chip tone="ok" check label={t.paid} /> : <Chip tone="warn" label={t.feeDue} />);

  function onNext() {
    q.next.mutate(undefined, {
      onSuccess: (res) => {
        const who = res.now ?? res.finished;
        if (who) show({ message: t.snackCalled(who.serial_number, who.patient_name), actionLabel: t.undo, onAction: () => q.undoNext(res) });
      },
      onError: (e) => show({ message: e instanceof OfflineError ? t.offline : e.message }),
    });
  }

  const header = (
    <HomeHeader
      title={t.title}
      actions={
        <>
          <HeaderIcon name="flag" label={dx.today.remarks} onPress={() => setSheet('remarks')} />
          <HeaderIcon name="sliders" label={dx.today.settings} onPress={() => setSheet('settings')} />
        </>
      }
      sub={<QueueHeaderSub chamber={q.chamber} chambers={q.chambers} date={null} onPick={q.setChamberId} pickTitle="Chamber" />}
    />
  );

  if (q.ctx.isLoading) {
    return (
      <Desk>
        {header}
        <ActivityIndicator style={{ marginTop: 40 }} color={p.tint} />
      </Desk>
    );
  }
  if (!q.chamber) {
    return (
      <Desk>
        {header}
        <Card style={{ marginTop: 12 }}>
          <Empty>{t.noChamber}</Empty>
        </Card>
      </Desk>
    );
  }

  return (
    <Desk>
      <ScrollView
        contentContainerStyle={{ paddingBottom: (dock ? BAR : 0) + 24 }}
        refreshControl={<RefreshControl refreshing={q.day.isRefetching} onRefresh={q.refresh} tintColor={p.tint} />}
      >
        {header}

        {q.date && q.today ? (
          <DayStepper date={q.date} today={q.today} onChange={q.setDate} visitingDays={q.chamber.visiting_days} pastDays={365} />
        ) : null}
        <MetricsStrip m={q.metrics.data} />

        <View style={{ marginTop: 12 }}>
          {serving ? (
            <Card>
              <View style={{ flexDirection: 'row', gap: 16, padding: 14, alignItems: 'center' }}>
                <TokenBoard value={String(serving.serial_number)} caption={t.now} accessibilityLabel={t.nowSeeing(serving.serial_number)} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text display size={21} numberOfLines={2}>
                    {serving.patient_name}
                  </Text>
                  <Text size={14} tone="label2" style={{ marginTop: 2 }}>
                    {[serving.patient_gender === 'F' ? t.female : serving.patient_gender === 'M' ? t.male : null, serving.patient_age]
                      .filter(Boolean)
                      .join(', ')}
                    {` · ${serving.is_returning ? t.followUp : t.newPatient}`}
                  </Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                    {serving.fees_paid ? <Chip tone="ok" check label={t.feePaid} /> : <Chip tone="warn" label={t.feeDue} />}
                    {serving.prescription_count ? <Chip tone="ok" check label={t.rxOnFile} /> : null}
                    {serving.follow_up_date ? <Chip tone="tint" label={t.followUpOn(dayLabel(serving.follow_up_date, 'en'))} /> : null}
                  </View>
                </View>
              </View>
              <Groove inset={0} />
              <View style={{ flexDirection: 'row', gap: 8, padding: 10 }}>
                <Key compact variant="plain" label="Details" onPress={() => setOpenId(serving.id)} style={{ flex: 1, height: 46 }} />
                <Key compact variant="tonal" label={t.addRx} trailing="camera" busy={rxBusy} onPress={() => addRx(serving)} style={{ flex: 1, height: 46 }} />
                <Key compact variant="tonal" label={t.setFollowUp} onPress={() => setFollowUpFor(serving)} style={{ flex: 1, height: 46 }} />
              </View>
            </Card>
          ) : (
            <Card>
              <Empty>{t.emptyNow(waiting.length > 0)}</Empty>
            </Card>
          )}
        </View>

        <SectionHead title={t.waiting(waiting.length)} />
        <Card>
          {waiting.length ? (
            waiting.map((a, i) => (
              <View key={a.id}>
                {i ? <Groove /> : null}
                <Row leading={<SerialBadge value={String(a.serial_number)} state="arrived" />} title={a.patient_name} meta={meta(a)} trailing={feeChip(a)} onPress={() => setOpenId(a.id)} />
              </View>
            ))
          ) : (
            <Empty>{t.emptyWaiting}</Empty>
          )}
        </Card>

        <SectionHead
          title={t.notArrived(booked.length)}
          right={
            !q.isPast ? (
              <Text size={13.5} weight="semibold" tone="tint" onPress={() => setSheet('add')} accessibilityRole="button">
                {`+ ${dx.today.addPatient}`}
              </Text>
            ) : undefined
          }
        />
        <Card>
          {booked.length ? (
            booked.map((a, i) => (
              <View key={a.id}>
                {i ? <Groove /> : null}
                <Row leading={<SerialBadge value={String(a.serial_number)} />} title={a.patient_name} meta={meta(a)} trailing={feeChip(a)} onPress={() => setOpenId(a.id)} />
              </View>
            ))
          ) : (
            <Empty>{total ? t.emptyBooked : t.noBookings}</Empty>
          )}
        </Card>

        {done.length ? (
          <>
            <SectionHead
              title={t.consultedSection(done.length)}
              right={
                <Text size={13.5} weight="semibold" tone="tint" onPress={() => setDoneOpen((o) => !o)} accessibilityRole="button">
                  {doneOpen ? t.hide : t.show}
                </Text>
              }
            />
            {doneOpen ? (
              <Card>
                {done.map((a, i) => (
                  <View key={a.id}>
                    {i ? <Groove /> : null}
                    <Row leading={<SerialBadge value={String(a.serial_number)} state="done" />} title={a.patient_name} meta={meta(a)} onPress={() => setOpenId(a.id)} />
                  </View>
                ))}
              </Card>
            ) : null}
          </>
        ) : null}
      </ScrollView>

      {dock ? (
      <View style={{ position: 'absolute', left: 16, right: 16, bottom: 12 }}>
        {nextUp ? (
          <Key big label={t.nextPatient} sub={`#${nextUp.serial_number} · ${nextUp.patient_name}`} trailing="next" onPress={onNext} busy={q.next.isPending} />
        ) : (
          <Key
            big
            label={serving ? t.doneWith(serving.patient_name) : t.noOneWaiting}
            sub={t.bookedNotArrived(booked.length)}
            trailing="check"
            onPress={onNext}
            disabled={!serving}
            busy={q.next.isPending}
          />
        )}
      </View>
      ) : null}
      <AppointmentSheet
        appointment={opened}
        onClose={() => setOpenId(null)}
        role="doctor"
        settings={q.settings.data}
        onPatch={(id, change) => q.patch.mutateAsync({ id, change })}
        onChanged={q.refresh}
        onOpenHistory={(a) => {
          setOpenId(null);
          openHistory(a);
        }}
      />
      <ChamberSettingsSheet chamberId={q.chamber.id} visible={sheet === 'settings'} onClose={() => setSheet(null)} role="doctor" />
      <RemarksSheet chamberId={q.chamber.id} date={q.date} visible={sheet === 'remarks'} onClose={() => setSheet(null)} />
      {q.date ? (
        <AddPatientSheet
          visible={sheet === 'add'}
          onClose={() => setSheet(null)}
          chamberId={q.chamber.id}
          date={q.date}
          nextSerial={total + 1}
          onAdded={(a) => {
            q.refresh();
            show({ message: `#${a.serial_number} · ${a.patient_name}` });
          }}
        />
      ) : null}
      <SetFollowUpSheet appointment={followUpFor} onClose={() => setFollowUpFor(null)} onSet={setFollowUp} />
      <SnackbarHost bottom={dock ? BAR : 0} />
    </Desk>
  );
}
