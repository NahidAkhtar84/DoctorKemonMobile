import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';

import { districts, divisions, doctorNameBn, searchDoctors, specializationGroups, type DoctorCard, type Place, type SearchFilters } from '@/api/doctors';
import { patientAppointments, patientQueue, type PatientAppointment } from '@/api/scheduling';
import { bnDigits, relativeDayBn, taka, todayISO } from '@/i18n/format';
import { patient as t } from '@/i18n/strings';
import { fonts, usePalette } from '@/theme';
import { Card, Chip, Choice, Desk, Empty, Groove, HomeHeader, Icon, Row, SectionHead, Sheet, SmallKey, Text } from '@/ui';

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
  const [query, setQuery] = useState('');
  const search = useDebounced(query.trim(), 350);

  const upcoming = useQuery({ queryKey: ['patient-upcoming'], queryFn: () => patientAppointments('upcoming', 1) });
  const [filters, setFilters] = useState<SearchFilters & { specName?: string; placeName?: string }>({});
  const [panel, setPanel] = useState<'spec' | 'place' | null>(null);
  const { specName, placeName, ...apiFilters } = filters;
  const doctors = useInfiniteQuery({
    queryKey: ['doctors', search, apiFilters],
    queryFn: ({ pageParam }) => searchDoctors(search, pageParam, apiFilters),
    initialPageParam: 1,
    getNextPageParam: (last, all) => (last.next ? all.length + 1 : undefined),
  });
  const doctorList = doctors.data?.pages.flatMap((pg) => pg.results) ?? [];
  const next = upcoming.data?.results.find((a) => a.status === 'SCHEDULED' || a.status === 'ATTENDED');

  return (
    <Desk>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40 }}>
        <HomeHeader />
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

        <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginTop: 10 }}>
          <Chip tone={specName ? 'tint' : 'plain'} label={specName ?? 'বিশেষজ্ঞ'} icon="cd" onPress={() => setPanel('spec')} />
          <Chip tone={placeName ? 'tint' : 'plain'} label={placeName ?? 'এলাকা'} icon="cd" onPress={() => setPanel('place')} />
          {specName || placeName ? <Chip label="সব দেখুন" icon="x" onPress={() => setFilters({})} /> : null}
        </View>

        {next ? <TicketStub a={next} /> : null}

        <SectionHead title={t.doctors} />
        <Card>
          {doctors.isLoading ? (
            <ActivityIndicator style={{ padding: 20 }} color={p.tint} />
          ) : doctorList.length ? (
            doctorList.map((d, i) => (
              <View key={d.id}>
                {i ? <Groove inset={70} /> : null}
                <DoctorRow d={d} />
              </View>
            ))
          ) : (
            <Empty>{t.noDoctors}</Empty>
          )}
        </Card>
        {doctors.hasNextPage ? (
          <View style={{ alignItems: 'center', marginTop: 14 }}>
            <SmallKey label={doctors.isFetchingNextPage ? '…' : 'আরও ডাক্তার দেখুন'} onPress={() => void doctors.fetchNextPage()} />
          </View>
        ) : null}
      </ScrollView>
      <FilterSheet
        kind={panel}
        onClose={() => setPanel(null)}
        onSpec={(g) => setFilters((f) => ({ ...f, specialization_group_ids: g?.id, specName: g ? g.name_bn || g.name_en : undefined }))}
        onPlace={(division, district) =>
          setFilters((f) => ({
            ...f,
            division_id: district ? undefined : division?.id,
            district_id: district?.id,
            placeName: district ? district.name_bn || district.name_en : division ? division.name_bn || division.name_en : undefined,
          }))
        }
      />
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

/** Narrow the doctor list by specialty, or by division then district (the web home's filters). */
function FilterSheet({ kind, onClose, onSpec, onPlace }: { kind: 'spec' | 'place' | null; onClose: () => void; onSpec: (g: Place | null) => void; onPlace: (division: Place | null, district: Place | null) => void }) {
  const p = usePalette();
  const specs = useQuery({ queryKey: ['spec-groups'], queryFn: specializationGroups, enabled: kind === 'spec', staleTime: Infinity });
  const divs = useQuery({ queryKey: ['divisions'], queryFn: divisions, enabled: kind === 'place', staleTime: Infinity });
  const [division, setDivision] = useState<Place | null>(null);
  const dists = useQuery({ queryKey: ['districts', division?.id], queryFn: () => districts(division!.id), enabled: !!division, staleTime: Infinity });
  const name = (x: Place) => x.name_bn || x.name_en;
  const pick = (list: Place[] | undefined, onPick: (x: Place) => void) =>
    !list ? (
      <ActivityIndicator color={p.tint} style={{ marginTop: 20 }} />
    ) : (
      <Choice<string> options={list.map((x) => ({ value: x.id, label: name(x) }))} value={null} onChange={(id) => id && onPick(list.find((x) => x.id === id)!)} />
    );

  return (
    <Sheet visible={!!kind} onClose={onClose} title={kind === 'spec' ? 'কোন বিষয়ের ডাক্তার' : 'কোন এলাকায়'} closeLabel="বন্ধ করুন">
      <View style={{ marginTop: 8 }}>
        {kind === 'spec'
          ? pick(specs.data, (g) => {
              onSpec(g);
              onClose();
            })
          : division
            ? (
              <>
                <Text size={14} tone="label2" style={{ marginBottom: 10 }}>
                  {name(division)}
                </Text>
                <View style={{ marginBottom: 12 }}>
                  <Chip
                    tone="tint"
                    label={`পুরো ${name(division)} বিভাগ`}
                    onPress={() => {
                      onPlace(division, null);
                      onClose();
                    }}
                  />
                </View>
                {pick(dists.data, (d) => {
                  onPlace(division, d);
                  onClose();
                })}
              </>
            )
            : pick(divs.data, setDivision)}
      </View>
    </Sheet>
  );
}
