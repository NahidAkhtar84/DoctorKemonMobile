import { useState } from 'react';
import { ActivityIndicator, Linking, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { ApiError, OfflineError, WEB_URL } from '@/api/client';
import { myDoctorProfile, saveMyDoctorProfile, type MyDoctorProfile } from '@/api/doctor';
import { Screen } from '@/components/Screen';
import { dx } from '@/i18n/doctorApp';
import { clock } from '@/i18n/format';
import { usePalette } from '@/theme';
import { Card, CheckRow, Chip, Field, Groove, Key, Row, SectionHead, Text, useSnack } from '@/ui';

const t = dx.profile;

/**
 * The doctor's own profile. Basics, contact and what shows publicly are
 * edited here; degrees, fellowships and chambers are listed and edited on
 * the website (their forms need the full lookup catalogue).
 */
export default function DoctorProfileScreen() {
  const p = usePalette();
  const q = useQuery({ queryKey: ['my-doctor-profile'], queryFn: myDoctorProfile });
  return (
    <Screen title={t.title} onRefresh={() => void q.refetch()} refreshing={q.isRefetching}>
      {q.data ? <Form d={q.data} /> : <ActivityIndicator color={p.tint} style={{ marginTop: 30 }} />}
    </Screen>
  );
}

function Form({ d }: { d: MyDoctorProfile }) {
  const p = usePalette();
  const qc = useQueryClient();
  const snack = useSnack((s) => s.show);
  const init = () => ({
    nameEn: d.user?.name_en ?? '',
    nameBn: d.user?.name_bn ?? '',
    bio: d.bio ?? '',
    years: d.year_of_experience != null ? String(d.year_of_experience) : '',
    phone: d.business_phone ?? '',
    email: d.business_email ?? '',
    showBmdc: d.show_bmdc_number,
    showCollege: d.show_medical_college_beside_name,
  });
  const [f, setF] = useState(init);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof typeof f>(k: K) => (v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const dirty = JSON.stringify(f) !== JSON.stringify(init());

  async function save(extra: Record<string, unknown> = {}) {
    setBusy(true);
    setError(null);
    try {
      const saved = await saveMyDoctorProfile({
        user: { name_en: f.nameEn.trim(), name_bn: f.nameBn.trim() },
        bio: f.bio,
        year_of_experience: f.years ? Number(f.years) : null,
        business_phone: f.phone || null,
        business_email: f.email || null,
        show_bmdc_number: f.showBmdc,
        show_medical_college_beside_name: f.showCollege,
        ...extra,
      });
      qc.setQueryData(['my-doctor-profile'], saved);
      snack({ message: t.saved });
    } catch (e) {
      setError(e instanceof OfflineError ? 'No internet connection' : e instanceof ApiError ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  const pct = Math.round(d.profile_completion_percentage ?? 0);
  const editOnWeb = () => Linking.openURL(`${WEB_URL}/doctor/profile/me`);
  const college = typeof d.mbbs_or_bds_institution === 'string' ? d.mbbs_or_bds_institution : d.mbbs_or_bds_institution?.name_en;

  return (
    <View>
      <Card style={{ marginTop: 4 }}>
        <View style={{ padding: 16, gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text size={15} weight="semibold" style={{ flex: 1 }}>
              {dx.more.profileSub(pct)}
            </Text>
            {d.mark_as_completed ? <Chip tone="ok" check label={t.complete} /> : null}
          </View>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: p.surface2, boxShadow: p.shadow.well, overflow: 'hidden' }}>
            <View style={{ width: `${Math.max(3, pct)}%`, height: 8, backgroundColor: pct >= 100 ? p.ok : p.tint }} />
          </View>
          {!d.mark_as_completed && pct >= 100 ? <Key variant="tonal" compact label={t.markComplete} onPress={() => save({ mark_as_completed: true })} style={{ marginTop: 6 }} /> : null}
        </View>
      </Card>

      <View style={{ paddingHorizontal: 16 }}>
        <SectionHead title={t.basics} />
        <Field label={t.nameEn} value={f.nameEn} onChange={set('nameEn')} autoCapitalize="words" style={{ marginTop: 0 }} />
        <Field label={t.nameBn} value={f.nameBn} onChange={set('nameBn')} />
        <Field label="Years of experience" value={f.years} onChange={(v) => set('years')(v.replace(/\D/g, '').slice(0, 2))} keyboardType="number-pad" />
        <Field label="About you" value={f.bio} onChange={set('bio')} multiline />
        <Field label="Chamber contact phone" value={f.phone} onChange={set('phone')} keyboardType="phone-pad" />
        <Field label="Email" value={f.email} onChange={set('email')} keyboardType="email-address" autoCapitalize="none" />
        <Text size={13.5} tone="label2" style={{ marginTop: 14 }}>
          {[d.bmdc_number ? `${t.bmdc} ${d.bmdc_number}` : null, d.mbbs_or_bds, college].filter(Boolean).join(' · ')}
        </Text>
        <View style={{ marginTop: 8, gap: 4 }}>
          <CheckRow label={t.showBmdc} on={f.showBmdc} onToggle={() => set('showBmdc')(!f.showBmdc)} />
          <CheckRow label={t.showCollege} on={f.showCollege} onToggle={() => set('showCollege')(!f.showCollege)} />
        </View>
        {error ? (
          <Text size={14} tone="danger" style={{ marginTop: 10 }}>
            {error}
          </Text>
        ) : null}
        {dirty ? <Key label={t.save} busy={busy} disabled={!f.nameEn.trim()} onPress={() => save()} style={{ marginTop: 16 }} /> : null}
      </View>

      <SectionHead title={t.education} />
      <Card>
        {d.higher_qualifications.length ? (
          d.higher_qualifications.map((h, i) => (
            <View key={h.id}>
              {i ? <Groove /> : null}
              <Row title={h.qualification_name?.name ?? '—'} meta={[h.specialization?.name ?? h.specialization?.name_en, h.institution, h.year].filter(Boolean).join(' · ')} />
            </View>
          ))
        ) : (
          <Row title={t.none} />
        )}
      </Card>

      <SectionHead title={t.fellowships} />
      <Card>
        {d.fellowships_trainings.length ? (
          d.fellowships_trainings.map((x, i) => (
            <View key={x.id}>
              {i ? <Groove /> : null}
              <Row title={x.title ?? x.title_en ?? '—'} meta={[x.institution, x.year].filter(Boolean).join(' · ')} />
            </View>
          ))
        ) : (
          <Row title={t.none} />
        )}
      </Card>

      <SectionHead title={t.chambers} />
      <Card>
        {d.chamber_details.length ? (
          d.chamber_details.map((c, i) => (
            <View key={c.id}>
              {i ? <Groove /> : null}
              <Row
                title={c.chamber_name}
                meta={[c.address, c.visiting_info.map((v) => `${v.day.slice(0, 3)} ${clock(v.visiting_hours_from, 'en')}`).join(', ')].filter(Boolean).join(' · ')}
                trailing={c.is_primary ? <Chip tone="tint" label={t.primary} /> : null}
              />
            </View>
          ))
        ) : (
          <Row title={t.none} />
        )}
      </Card>
      <View style={{ paddingHorizontal: 16, marginTop: 14 }}>
        <Key variant="plain" label={t.editOnWeb} trailing="globe" onPress={editOnWeb} />
      </View>
    </View>
  );
}
