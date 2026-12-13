import { useState } from 'react';
import { ActivityIndicator, Linking, RefreshControl, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';

import { patientAppointments, type PatientAppointment } from '@/api/scheduling';
import { FollowUpSheet } from '@/components/FollowUpSheet';
import { bnDigits, clock, dayLabel, relativeDayBn } from '@/i18n/format';
import { usePalette } from '@/theme';
import { Card, Chip, Choice, Desk, Empty, Groove, HomeHeader, Icon, Key, Row, SerialBadge, SmallKey, SnackbarHost, Text, useSnack } from '@/ui';

type Section = 'upcoming' | 'history';
const STATUS: Record<string, string> = {
  SCHEDULED: 'সিরিয়াল নেওয়া',
  ATTENDED: 'চেম্বারে এসেছেন',
  CONSULTED: 'দেখানো হয়েছে',
  DOCTOR_MET: 'দেখানো হয়েছে',
  NOT_ATTENDED: 'যাননি',
  CANCELLED: 'বাতিল',
};

/** The patient's serials: what's coming (the next one up top), and past visits with follow-up and review prompts. */
export default function PatientAppointments() {
  const p = usePalette();
  const router = useRouter();
  const qc = useQueryClient();
  const snack = useSnack((s) => s.show);
  const [section, setSection] = useState<Section>('upcoming');
  const [followUpFor, setFollowUpFor] = useState<string | null>(null);
  const q = useInfiniteQuery({
    queryKey: ['patient-appointments', section],
    queryFn: ({ pageParam }) => patientAppointments(section, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last, all) => (last.next ? all.length + 1 : undefined),
  });
  const rows = q.data?.pages.flatMap((x) => x.results) ?? [];
  const next = section === 'upcoming' ? rows.find((a) => a.status === 'SCHEDULED' || a.status === 'ATTENDED') : undefined;
  const rest = rows.filter((a) => a !== next);

  const open = (a: PatientAppointment) => router.push({ pathname: '/patient/ticket/[id]', params: { id: a.id } });

  return (
    <Desk>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 24 }}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} tintColor={p.tint} />}
      >
        <HomeHeader title="আমার সিরিয়াল" />
        <View style={{ paddingHorizontal: 16 }}>
          <Choice<Section>
            options={[
              { value: 'upcoming', label: 'সামনের' },
              { value: 'history', label: 'আগের' },
            ]}
            value={section}
            onChange={(v) => v && setSection(v)}
          />
        </View>

        {next ? (
          <Card style={{ marginTop: 16 }}>
            <View style={{ padding: 16, gap: 6 }}>
              <Text size={13} tone="label2">
                পরের ভিজিট
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <SerialBadge value={bnDigits(next.serial_number)} state={next.status === 'ATTENDED' ? 'arrived' : 'booked'} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text size={17} weight="semibold" numberOfLines={1}>
                    {next.doctor_name ?? next.chamber_name}
                  </Text>
                  <Text size={14} tone="label2">
                    {[relativeDayBn(next.appointment_date), next.appointment_time ? clock(next.appointment_time, 'bn') : null].filter(Boolean).join(' · ')}
                  </Text>
                </View>
              </View>
              <Text size={14} tone="label2" numberOfLines={2}>
                {[next.chamber_name, next.chamber_address].filter(Boolean).join(', ')}
              </Text>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                <Key compact label="সিরিয়াল দেখুন" onPress={() => open(next)} style={{ flex: 1, height: 46 }} />
                {next.chamber_address ? (
                  <Key
                    compact
                    variant="plain"
                    label="ম্যাপে দেখুন"
                    trailing="pin"
                    onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${next.chamber_name} ${next.chamber_address}`)}`)}
                    style={{ flex: 1, height: 46 }}
                  />
                ) : null}
              </View>
            </View>
          </Card>
        ) : null}

        <Card style={{ marginTop: 16 }}>
          {q.isLoading ? (
            <ActivityIndicator color={p.tint} style={{ padding: 20 }} />
          ) : rest.length ? (
            rest.map((a, i) => (
              <View key={a.id}>
                {i ? <Groove /> : null}
                <Row
                  leading={<SerialBadge value={bnDigits(a.serial_number)} state={a.status === 'CONSULTED' || a.status === 'DOCTOR_MET' ? 'done' : a.status === 'ATTENDED' ? 'arrived' : 'booked'} />}
                  title={a.doctor_name ?? a.chamber_name}
                  meta={[dayLabel(a.appointment_date, 'bn'), STATUS[a.status]].filter(Boolean).join(' · ')}
                  onPress={() => open(a)}
                  trailing={
                    a.can_book_follow_up ? (
                      <Chip tone="tint" label="ফলো-আপ নিন" onPress={() => setFollowUpFor(a.id)} />
                    ) : a.can_review ? (
                      <Chip tone="warn" label="রিভিউ দিন" onPress={() => router.push('/patient/visits')} />
                    ) : (
                      <Icon name="cr" size={18} color={p.label3} />
                    )
                  }
                />
              </View>
            ))
          ) : !next ? (
            <Empty>{section === 'upcoming' ? 'সামনে কোনো সিরিয়াল নেই। হোম থেকে ডাক্তার খুঁজে সিরিয়াল নিন।' : 'আগের কোনো সিরিয়াল নেই'}</Empty>
          ) : null}
        </Card>
        {q.hasNextPage ? (
          <View style={{ alignItems: 'center', marginTop: 14 }}>
            <SmallKey label={q.isFetchingNextPage ? '…' : 'আরও দেখুন'} onPress={() => void q.fetchNextPage()} />
          </View>
        ) : null}
      </ScrollView>
      <FollowUpSheet
        appointmentId={followUpFor}
        onClose={() => setFollowUpFor(null)}
        onBooked={(b, wasAlready) => {
          void qc.invalidateQueries({ queryKey: ['patient-appointments'] });
          void qc.invalidateQueries({ queryKey: ['patient-upcoming'] });
          snack({ message: wasAlready ? `আগেই সিরিয়াল নেওয়া আছে · ${dayLabel(b.appointment_date, 'bn')}` : `ফলো-আপের সিরিয়াল ${bnDigits(b.serial_number)} · ${dayLabel(b.appointment_date, 'bn')}` });
        }}
      />
      <SnackbarHost />
    </Desk>
  );
}
