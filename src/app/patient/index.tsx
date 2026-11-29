import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';

import { doctorNameBn, searchDoctors, type DoctorCard } from '@/api/doctors';
import { patientAppointments, patientQueue, type PatientAppointment } from '@/api/scheduling';
import { bnDigits, relativeDayBn, taka, todayISO } from '@/i18n/format';
import { patient as t } from '@/i18n/strings';
import { fonts, usePalette } from '@/theme';
import { Card, Desk, Empty, Groove, HeaderIcon, HomeHeader, Icon, Row, SectionHead, Text } from '@/ui';

function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return v;
}

export default function PatientHome() {
  const p = usePalette();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const search = useDebounced(query.trim(), 350);

  const upcoming = useQuery({ queryKey: ['patient-upcoming'], queryFn: () => patientAppointments('upcoming', 1) });
  const doctors = useQuery({ queryKey: ['doctors', search], queryFn: () => searchDoctors(search) });
  const next = upcoming.data?.results.find((a) => a.status === 'SCHEDULED' || a.status === 'ATTENDED');

  return (
    <Desk>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40 }}>
        <HomeHeader
          actions={
            <>
              <HeaderIcon name="history" label={t.history} onPress={() => router.push('/patient/visits')} />
              <HeaderIcon name="user" label={t.account} onPress={() => router.push('/account')} />
            </>
          }
        />
        <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>
          <Text display size={30} accessibilityRole="header">
            {t.hero1} <Text display size={30} tone="tint">{t.hero2}</Text>
          </Text>
        </View>

        <View
          style={{
            marginHorizontal: 16,
            marginTop: 14,
            height: 50,
            borderRadius: 14,
            backgroundColor: p.surface,
            boxShadow: p.shadow.well,
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 14,
            gap: 8,
          }}
        >
          <Icon name="search" size={18} color={p.label2} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t.search}
            placeholderTextColor={p.label3}
            returnKeyType="search"
            accessibilityLabel={t.search}
            style={{ flex: 1, fontFamily: fonts.bn.regular, fontSize: 15, color: p.label, paddingVertical: 0 }}
          />
        </View>

        {next ? <TicketStub a={next} /> : null}

        <SectionHead title={t.doctors} />
        <Card>
          {doctors.isLoading ? (
            <ActivityIndicator style={{ padding: 20 }} color={p.tint} />
          ) : doctors.data?.results.length ? (
            doctors.data.results.map((d, i) => (
              <View key={d.id}>
                {i ? <Groove inset={70} /> : null}
                <DoctorRow d={d} />
              </View>
            ))
          ) : (
            <Empty>{t.noDoctors}</Empty>
          )}
        </Card>
      </ScrollView>
    </Desk>
  );
}

function DoctorRow({ d }: { d: DoctorCard }) {
  const p = usePalette();
  const router = useRouter();
  const chamber = d.chamber_details.find((c) => c.is_primary) ?? d.chamber_details[0];
  const spec = d.specializations?.[0];
  const place = chamber?.city?.name_bn || chamber?.district?.name_bn || chamber?.chamber_name;
  const name = doctorNameBn(d);
  // First letter of the bare name, after any title prefix (ডাঃ, অধ্যাপক ডাঃ …).
  const bare = name.replace(/^.*ডাঃ\s*/, '').replace(/^(মোঃ|মোহাম্মদ)\s*/, '');
  const initial = (bare.trim().charAt(0) || '•').toUpperCase();
  return (
    <Row
      accessibilityLabel={name}
      onPress={() => router.push({ pathname: '/patient/doctor/[id]', params: { id: d.id } })}
      leading={
        <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: p.tintSoft, alignItems: 'center', justifyContent: 'center', boxShadow: p.shadow.well }}>
          <Text display size={18} color={p.onTintSoft}>
            {initial}
          </Text>
        </View>
      }
      title={name}
      meta={[spec?.name_bn || spec?.name_en, d.mbbs_or_bds, place].filter(Boolean).join(' · ')}
      trailing={
        chamber?.new_patient_fee ? (
          <Text display size={15}>
            {taka(chamber.new_patient_fee, 'bn')}
          </Text>
        ) : undefined
      }
    />
  );
}

/** The torn-off stub of today's slip on the home screen; opens the full slip. */
function TicketStub({ a }: { a: PatientAppointment }) {
  const p = usePalette();
  const router = useRouter();
  const isToday = a.appointment_date === todayISO();
  const live = useQuery({ queryKey: ['queue', a.id], queryFn: () => patientQueue(a.id), enabled: isToday, refetchInterval: 20_000 });
  const line = !isToday
    ? (a.chamber_name ?? '')
    : live.data?.state === 'your_turn'
      ? t.yourTurnShort
      : live.data?.now_serving
        ? t.nowServingLine(bnDigits(live.data.now_serving), bnDigits(live.data.ahead))
        : t.notStarted;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t.serial} ${bnDigits(a.serial_number)}, ${relativeDayBn(a.appointment_date)}, ${a.doctor_name ?? ''}. ${line}`}
      onPress={() => router.push({ pathname: '/patient/ticket/[id]', params: { id: a.id } })}
      style={({ pressed }) => ({ marginHorizontal: 16, marginTop: 16, borderRadius: 12, transform: [{ scale: pressed ? 0.99 : 1 }], boxShadow: '0 1px 1px rgba(60,45,20,0.16), 0 8px 12px -4px rgba(15,35,60,0.2)' })}
    >
      <LinearGradient colors={p.paper} style={{ borderRadius: 12, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 }}>
        <View style={{ alignItems: 'center', paddingRight: 12, borderRightWidth: 1.5, borderStyle: 'dashed', borderRightColor: p.sep }}>
          <Text size={11} weight="semibold" tone="label2">
            {t.serial}
          </Text>
          <Text display="heavy" size={30} color={p.ink}>
            {bnDigits(a.serial_number)}
          </Text>
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text size={15} weight="semibold" numberOfLines={1}>
            {relativeDayBn(a.appointment_date)}, {a.doctor_name}
          </Text>
          <Text size={13.5} tone={live.data?.state === 'your_turn' ? 'tint' : 'label2'} numberOfLines={1}>
            {line}
          </Text>
        </View>
        <Icon name="cr" size={18} color={p.label3} />
      </LinearGradient>
    </Pressable>
  );
}
