import { ActivityIndicator, FlatList, Image, Linking, Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';

import { ApiError } from '@/api/client';
import { patientDetail, type PatientVisit } from '@/api/scheduling';
import { dayLabel } from '@/i18n/format';
import { doctor } from '@/i18n/strings';
import { usePalette } from '@/theme';
import { BackHeader, Card, Chip, Desk, Empty, Icon, SectionHead, Text } from '@/ui';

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

  const who = d?.patient;
  const meta = who ? [who.gender === 'F' ? doctor.female : who.gender === 'M' ? doctor.male : null, who.age != null ? `${who.age}` : null, who.phone].filter(Boolean).join(' · ') : '';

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
          data={d.visits}
          keyExtractor={(v) => v.id}
          contentContainerStyle={{ paddingBottom: 40, gap: 12 }}
          ListHeaderComponent={
            <View>
              <Text size={14.5} tone="label2" style={{ paddingHorizontal: 20 }}>
                {meta}
              </Text>
              {d.access.status !== 'APPROVED' ? (
                <Text size={13} tone="label3" style={{ paddingHorizontal: 20, marginTop: 6 }}>
                  {d.access.status === 'NO_ACCOUNT' ? t.noAccount : t.hiddenOthers}
                </Text>
              ) : null}
              <SectionHead title={t.visits(d.visits.length)} />
            </View>
          }
          renderItem={({ item }) => <VisitCard v={item} />}
        />
      )}
    </Desk>
  );
}

function VisitCard({ v }: { v: PatientVisit }) {
  const p = usePalette();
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
            <Chip tone={v.follow_up_status === 'booked' ? 'ok' : 'plain'} check={v.follow_up_status === 'booked'} label={v.follow_up_status === 'booked' ? t.followUpBooked : t.followUpPending} />
          </View>
        ) : null}
        {v.prescriptions.length ? (
          <View style={{ marginTop: 10 }}>
            <Text size={12.5} weight="semibold" tone="label2" style={{ marginBottom: 6 }}>
              {t.rx}
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {v.prescriptions.map((rx) => (
                <Pressable
                  key={rx.id}
                  accessibilityRole="imagebutton"
                  accessibilityLabel={rx.name}
                  disabled={!rx.url}
                  onPress={() => rx.url && Linking.openURL(rx.url)}
                  style={{ width: 64, height: 80, borderRadius: 10, backgroundColor: p.surface2, boxShadow: p.shadow.liftSm, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}
                >
                  {rx.url && rx.content_type?.startsWith('image/') ? (
                    <Image source={{ uri: rx.url }} style={{ width: 64, height: 80 }} resizeMode="cover" />
                  ) : (
                    <Icon name="file" color={p.label2} />
                  )}
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}
      </View>
    </Card>
  );
}
