import { useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { canBook, doctorNameBn, doctorProfile, weekdayName, type Chamber, type BookingResult } from '@/api/doctors';
import { BookingSheet } from '@/components/BookingSheet';
import { DoctorReviewsSection } from '@/components/DoctorReviewsSection';
import { bnDigits, clock, taka, todayISO } from '@/i18n/format';
import { patient } from '@/i18n/strings';
import { usePalette } from '@/theme';
import { BackHeader, Card, Desk, Empty, HeaderIcon, Icon, Key, SnackbarHost, Text, useSnack } from '@/ui';

const t = patient.profile;
const WEEK: [string, string][] = [
  ['Saturday', 'শনি'],
  ['Sunday', 'রবি'],
  ['Monday', 'সোম'],
  ['Tuesday', 'মঙ্গল'],
  ['Wednesday', 'বুধ'],
  ['Thursday', 'বৃহঃ'],
  ['Friday', 'শুক্র'],
];

export default function DoctorProfileScreen() {
  const p = usePalette();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const show = useSnack((s) => s.show);
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useQuery({ queryKey: ['doctor', id], queryFn: () => doctorProfile(id) });
  const [booking, setBooking] = useState<Chamber | null>(null);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/patient'));

  if (!q.data) {
    return (
      <Desk>
        <BackHeader title="" onBack={back} backLabel={patient.back} />
        {q.isLoading ? <ActivityIndicator style={{ marginTop: 40 }} color={p.tint} /> : <Empty>{q.error?.message ?? ''}</Empty>}
      </Desk>
    );
  }

  const d = q.data;
  const name = doctorNameBn(d);
  const nameEn = d.user?.name_en || d.seed_name || '';
  const specs = (d.specializations ?? []).map((s) => s.name_bn || s.name_en).filter(Boolean) as string[];
  const degrees = [d.mbbs_or_bds, ...d.higher_qualifications.map((h) => h.qualification_name?.name)].filter(Boolean).join(', ');
  const chambers = [...d.chamber_details].filter((c) => c.is_active !== false).sort((a, b) => Number(b.is_primary) - Number(a.is_primary));
  const bookable = chambers.find((c) => canBook(d, c));
  const today = weekdayName(todayISO());

  function onBooked(r: BookingResult, forSelf: boolean, who: string) {
    const s = bnDigits(r.booked_appointment.serial_number);
    qc.invalidateQueries({ queryKey: ['patient-upcoming'] });
    if (forSelf) {
      router.push({ pathname: '/patient/ticket/[id]', params: { id: r.booked_appointment.id } });
      show({ message: r.already_booked ? patient.booking.already : patient.booking.snack(s) });
    } else {
      show({ message: patient.booking.snackOther(who, s) });
    }
  }

  return (
    <Desk>
      <BackHeader
        title={name}
        onBack={back}
        backLabel={patient.back}
        actions={
          <HeaderIcon
            name="swap"
            label={t.share}
            onPress={() => Share.share({ message: [name, d.canonical_url].filter(Boolean).join('\n') }).catch(() => {})}
          />
        }
      />
      <ScrollView contentContainerStyle={{ paddingBottom: (bookable ? 96 : 32) + insets.bottom }}>
        {/* The chamber signboard: a quiet painted sign with an aluminium top rail. */}
        <View style={{ marginHorizontal: 16, marginTop: 4, borderRadius: 14, overflow: 'hidden', boxShadow: p.shadow.lift }}>
          <LinearGradient colors={['#3a8fbf', '#1a5a80']} style={StyleSheet.absoluteFill} />
          <LinearGradient colors={['#e8eef3', '#9fb0bf']} style={{ height: 7 }} />
          <View style={{ padding: 18, paddingTop: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <Text display size={25} color="#ffffff" style={{ textShadowColor: 'rgba(0,0,0,0.25)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 1 }}>
                {name}
              </Text>
              {d.user?.is_verified ? (
                <View accessible accessibilityRole="image" accessibilityLabel={t.verified}>
                  <Icon name="seal" size={20} color="#bfe6ff" />
                </View>
              ) : null}
            </View>
            {nameEn ? (
              <Text lang="en" size={14} color="rgba(255,255,255,0.8)">
                {nameEn}
              </Text>
            ) : null}
            {degrees || d.current_working_position_bn ? (
              <Text size={14} color="rgba(255,255,255,0.92)" style={{ marginTop: 6 }}>
                {[degrees, d.current_working_position_bn, d.current_working_place_bn].filter(Boolean).join(' · ')}
              </Text>
            ) : null}
            {specs.length || d.year_of_experience ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
                {[...specs, d.year_of_experience ? t.years(bnDigits(d.year_of_experience)) : null].filter(Boolean).map((s) => (
                  <View key={s as string} style={{ paddingHorizontal: 10, paddingVertical: 3, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)' }}>
                    <Text size={13} weight="medium" color="#ffffff">
                      {s as string}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        </View>

        <Text size={13.5} weight="semibold" tone="label2" style={{ paddingHorizontal: 20, paddingTop: 22, paddingBottom: 8 }}>
          {t.chambers}
        </Text>
        <View style={{ gap: 12 }}>
          {chambers.map((c) => {
            const sitsToday = c.visiting_info.some((v) => v.day === today);
            const hours = c.visiting_info[0];
            const place = [c.address, c.city?.name_bn || c.district?.name_bn].filter(Boolean).join(', ');
            const inApp = canBook(d, c);
            return (
              <Card key={c.id}>
                <View style={{ padding: 14, flexDirection: 'row', gap: 12 }}>
                  <View style={{ width: 40, height: 40, borderRadius: 11, backgroundColor: p.tintSoft, alignItems: 'center', justifyContent: 'center', boxShadow: p.shadow.well }}>
                    <Icon name="pin" size={18} color={p.onTintSoft} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text size={16} weight="semibold">
                      {c.health_care_facility?.name_bn || c.chamber_name}
                    </Text>
                    {place ? (
                      <Text size={13.5} tone="label2">
                        {place}
                      </Text>
                    ) : null}
                    {sitsToday ? (
                      <Text size={13.5} weight="semibold" tone="ok">
                        {t.sitsToday}
                      </Text>
                    ) : null}
                  </View>
                </View>
                {c.visiting_info.length ? (
                  <>
                    <View style={{ flexDirection: 'row', gap: 4, paddingHorizontal: 14 }}>
                      {WEEK.map(([en, bn]) => {
                        const on = c.visiting_info.some((v) => v.day === en);
                        const td = en === today;
                        return (
                          <View
                            key={en}
                            style={{
                              flex: 1,
                              height: 34,
                              borderRadius: 8,
                              alignItems: 'center',
                              justifyContent: 'center',
                              backgroundColor: on ? (td ? p.tint : p.tintSoft) : 'transparent',
                              boxShadow: on ? undefined : `inset 0 0 0 1px ${p.sep}`,
                            }}
                          >
                            <Text size={12} weight={on ? 'semibold' : 'regular'} color={on ? (td ? p.onTint : p.onTintSoft) : p.label3}>
                              {bn}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                    {hours ? (
                      <Text size={13.5} tone="label2" style={{ paddingHorizontal: 14, paddingTop: 8 }}>
                        {`${clock(hours.visiting_hours_from.slice(0, 5), 'bn')} – ${clock(hours.visiting_hours_to.slice(0, 5), 'bn')}`}
                      </Text>
                    ) : null}
                  </>
                ) : (
                  <Text size={13.5} tone="label3" style={{ paddingHorizontal: 14 }}>
                    {t.noSchedule}
                  </Text>
                )}
                <View style={{ flexDirection: 'row', marginTop: 12, borderTopWidth: 1, borderTopColor: p.sep }}>
                  {[
                    [t.newFee, c.new_patient_fee ? taka(c.new_patient_fee, 'bn') : '—'],
                    [t.oldFee, c.old_patient_fee ? taka(c.old_patient_fee, 'bn') : '—'],
                    [t.serialFact, inApp ? t.serialInApp : t.serialByPhone],
                  ].map(([k, v], i) => (
                    <View key={k} style={{ flex: 1, padding: 12, borderLeftWidth: i ? 1 : 0, borderLeftColor: p.sep }}>
                      <Text size={12} tone="label2">
                        {k}
                      </Text>
                      <Text display size={16}>
                        {v}
                      </Text>
                    </View>
                  ))}
                </View>
                {c.phone || (inApp && c.id !== bookable?.id) ? (
                  <View style={{ flexDirection: 'row', gap: 8, padding: 12, paddingTop: 0 }}>
                    {c.phone ? (
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => Linking.openURL(`tel:${c.phone}`)}
                        style={({ pressed }) => ({ flex: 1, height: 44, borderRadius: 999, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: p.surface2, boxShadow: pressed ? p.shadow.well : p.shadow.liftSm })}
                      >
                        <Icon name="phone" size={16} color={p.tint} />
                        <Text size={14} weight="semibold" tone="tint">
                          {t.callChamber}
                        </Text>
                      </Pressable>
                    ) : null}
                    {inApp && c.id !== bookable?.id ? <Key label={t.book} variant="tonal" onPress={() => setBooking(c)} style={{ flex: 1, height: 44 }} /> : null}
                  </View>
                ) : null}
              </Card>
            );
          })}
        </View>
        <DoctorReviewsSection d={d} />
      </ScrollView>

      {bookable ? (
        <View style={{ position: 'absolute', left: 16, right: 16, bottom: insets.bottom + 12 }}>
          <Key
            label={t.book}
            sub={bookable.visiting_info.some((v) => v.day === today) ? t.bookToday : undefined}
            onPress={() => setBooking(bookable)}
          />
        </View>
      ) : null}
      {booking ? <BookingSheet visible={!!booking} onClose={() => setBooking(null)} doctorName={name} chamber={booking} onBooked={onBooked} /> : null}
      <SnackbarHost bottom={bookable ? 64 : 0} />
    </Desk>
  );
}
