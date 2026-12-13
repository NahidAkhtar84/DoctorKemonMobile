import { useState } from 'react';
import { ActivityIndicator, FlatList, Image, Linking, Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { ApiError, OfflineError } from '@/api/client';
import { requestHistoryAccess } from '@/api/doctor';
import { attachAppointmentRx, CONSULTED, deleteAppointmentRx, patientDetail, type PatientVisit } from '@/api/scheduling';
import { capturePrescription, choosePhotoSource, PermissionDenied } from '@/native/prescriptionPhoto';
import { dayLabel } from '@/i18n/format';
import { doctor } from '@/i18n/strings';
import { usePalette } from '@/theme';
import { ask, BackHeader, Card, Choice, Chip, Desk, Empty, Icon, Key, SectionHead, Text } from '@/ui';

const t = doctor.patient;

/**
 * A patient's visits as the doctor sees them: vitals, notes, prescriptions
 * and the follow-up asked for. Visits with other doctors appear only when the
 * patient has shared their history.
 */
export default function DoctorPatient() {
  const p = usePalette();
  const router = useRouter();
  const { phone, name } = useLocalSearchParams<{ phone: string; name?: string }>();
  const q = useQuery({
    queryKey: ['doctor-patient', phone],
    queryFn: () => patientDetail(phone),
    enabled: !!phone,
    retry: (n, e) => !(e instanceof ApiError && e.status === 404) && n < 2,
  });
  const firstVisit = q.error instanceof ApiError && q.error.status === 404;
  const d = q.data;
  const back = () => (router.canGoBack() ? router.back() : router.replace('/doctor'));
  const qc = useQueryClient();
  const [scope, setScope] = useState<'all' | 'mine'>('all');
  const [asking, setAsking] = useState(false);
  const reload = () => void qc.invalidateQueries({ queryKey: ['doctor-patient', phone] });
  const visits = d ? (scope === 'mine' ? d.visits.filter((v) => v.is_mine) : d.visits) : [];
  const canUpload = !!d?.features.prescription_upload;

  async function askAccess() {
    setAsking(true);
    try {
      await requestHistoryAccess(phone);
      reload();
    } catch (e) {
      ask(e instanceof OfflineError ? doctor.offline : e instanceof Error ? e.message : String(e));
    } finally {
      setAsking(false);
    }
  }

  const who = d?.patient;
  const meta = who
    ? [who.gender === 'F' ? doctor.female : who.gender === 'M' ? doctor.male : null, who.age != null ? `${who.age}` : null, who.phone]
        .filter(Boolean)
        .join(' · ')
    : '';

  return (
    <Desk>
      <BackHeader title={who?.name || name || t.title} onBack={back} backLabel="Back" />
      {q.isLoading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={p.tint} />
      ) : firstVisit ? (
        <Card style={{ marginTop: 8 }}>
          <Empty>{t.firstVisit}</Empty>
        </Card>
      ) : !d ? (
        <Card style={{ marginTop: 8 }}>
          <Empty>{q.error?.message ?? ''}</Empty>
        </Card>
      ) : (
        <FlatList
          data={visits}
          keyExtractor={(v) => v.id}
          contentContainerStyle={{ paddingBottom: 40, gap: 12 }}
          ListHeaderComponent={
            <View>
              <Text size={14.5} tone="label2" style={{ paddingHorizontal: 20 }}>
                {meta}
              </Text>
              {d.access.status !== 'APPROVED' ? (
                <Text size={13} tone="label3" style={{ paddingHorizontal: 20, marginTop: 6 }}>
                  {d.access.status === 'NO_ACCOUNT'
                    ? t.noAccount
                    : d.access.status === 'PENDING'
                      ? 'Access asked. The patient decides in their app.'
                      : t.hiddenOthers}
                </Text>
              ) : null}
              {d.access.can_request ? (
                <View style={{ paddingHorizontal: 16, marginTop: 10 }}>
                  <Key variant="tonal" compact label="Ask to see full history" trailing="lock" busy={asking} onPress={askAccess} />
                </View>
              ) : null}
              {d.access.status === 'APPROVED' && d.visits.some((v) => !v.is_mine) ? (
                <View style={{ paddingHorizontal: 16, marginTop: 12 }}>
                  <Choice<'all' | 'mine'>
                    options={[
                      { value: 'all', label: 'All doctors' },
                      { value: 'mine', label: 'Mine' },
                    ]}
                    value={scope}
                    onChange={(v) => v && setScope(v)}
                  />
                </View>
              ) : null}
              <SectionHead title={t.visits(visits.length)} />
            </View>
          }
          renderItem={({ item }) => <VisitCard v={item} canUpload={canUpload} onChanged={reload} />}
        />
      )}
    </Desk>
  );
}

function VisitCard({ v, canUpload, onChanged }: { v: PatientVisit; canUpload: boolean; onChanged: () => void }) {
  const p = usePalette();
  const [busy, setBusy] = useState(false);
  const editable = canUpload && v.is_mine && (v.status === 'ATTENDED' || CONSULTED.includes(v.status));

  async function addRx() {
    const source = await choosePhotoSource({
      title: doctor.addRx,
      camera: doctor.rxCamera,
      library: doctor.rxLibrary,
      cancel: doctor.cancel,
    });
    if (!source) return;
    setBusy(true);
    try {
      const id = await capturePrescription(source);
      if (!id) return;
      await attachAppointmentRx(v.id, [id]);
      onChanged();
    } catch (e) {
      ask(e instanceof PermissionDenied ? doctor.permission : e instanceof OfflineError ? doctor.offline : doctor.rxFailed);
    } finally {
      setBusy(false);
    }
  }

  function removeRx(docId: string) {
    ask('Remove this prescription?', undefined, [
      {
        label: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteAppointmentRx(v.id, docId);
            onChanged();
          } catch (e) {
            ask(e instanceof Error ? e.message : String(e));
          }
        },
      },
      { label: doctor.cancel, style: 'cancel' },
    ]);
  }
  const vitals = [
    v.weight_kg != null ? t.weight(v.weight_kg) : null,
    v.blood_pressure ? t.bp(v.blood_pressure) : null,
    v.pulse_bpm != null ? t.pulse(v.pulse_bpm) : null,
  ].filter(Boolean);
  return (
    <Card>
      <View style={{ padding: 14, gap: 4 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <Text size={16} weight="semibold">
            {dayLabel(v.appointment_date, 'en')}
          </Text>
          {!v.is_mine && v.doctor_name ? <Chip tone="tint" label={t.elsewhere(v.doctor_name)} /> : null}
        </View>
        <Text size={13.5} tone="label2" numberOfLines={1}>
          {v.chamber_name}
        </Text>
        {vitals.length ? (
          <Text size={14.5} style={{ marginTop: 4 }}>
            {vitals.join(' · ')}
          </Text>
        ) : null}
        {v.notes ? (
          <View style={{ marginTop: 6 }}>
            <Text size={12.5} weight="semibold" tone="label2">
              {t.notes}
            </Text>
            <Text size={14.5}>{v.notes}</Text>
          </View>
        ) : null}
        {v.follow_up_date ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
            <Icon name="repeat" size={16} color={p.tint} />
            <Text size={14} weight="medium" tone="tint">
              {doctor.followUpOn(dayLabel(v.follow_up_date, 'en'))}
            </Text>
            <Chip
              tone={v.follow_up_status === 'booked' ? 'ok' : 'plain'}
              check={v.follow_up_status === 'booked'}
              label={v.follow_up_status === 'booked' ? t.followUpBooked : t.followUpPending}
            />
          </View>
        ) : null}
        {v.prescriptions.length || editable ? (
          <View style={{ marginTop: 10 }}>
            <Text size={12.5} weight="semibold" tone="label2" style={{ marginBottom: 6 }}>
              {t.rx}
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {v.prescriptions.map((rx) => (
                <View key={rx.id}>
                  <Pressable
                    accessibilityRole="imagebutton"
                    accessibilityLabel={rx.name}
                    disabled={!rx.url}
                    onPress={() => rx.url && Linking.openURL(rx.url)}
                    style={{
                      width: 64,
                      height: 80,
                      borderRadius: 10,
                      backgroundColor: p.surface2,
                      boxShadow: p.shadow.liftSm,
                      overflow: 'hidden',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {rx.url && rx.content_type?.startsWith('image/') ? (
                      <Image source={{ uri: rx.url }} style={{ width: 64, height: 80 }} resizeMode="cover" />
                    ) : (
                      <Icon name="file" color={p.label2} />
                    )}
                  </Pressable>
                  {editable && rx.can_delete ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Remove prescription"
                      hitSlop={8}
                      onPress={() => removeRx(rx.id)}
                      style={{
                        position: 'absolute',
                        top: -6,
                        right: -6,
                        width: 24,
                        height: 24,
                        borderRadius: 12,
                        backgroundColor: p.surface,
                        boxShadow: p.shadow.liftSm,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Icon name="x" size={14} color={p.danger} />
                    </Pressable>
                  ) : null}
                </View>
              ))}
              {editable ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={doctor.addRx}
                  disabled={busy}
                  onPress={addRx}
                  style={({ pressed }) => ({
                    width: 64,
                    height: 80,
                    borderRadius: 10,
                    borderWidth: 1.5,
                    borderStyle: 'dashed',
                    borderColor: p.tint,
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: pressed ? p.shadow.well : undefined,
                  })}
                >
                  {busy ? <ActivityIndicator color={p.tint} /> : <Icon name="camera" color={p.tint} />}
                </Pressable>
              ) : null}
            </View>
          </View>
        ) : null}
      </View>
    </Card>
  );
}
