import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { getMe, saveMe, type Me } from '@/api/auth';
import { ApiError, OfflineError } from '@/api/client';
import { AccountScreen } from '@/app/account';
import { bnDigits } from '@/i18n/format';
import { groupLocal, toLocalDigits } from '@/lib/phone';
import { useSession } from '@/state/session';
import { usePalette } from '@/theme';
import { Card, Choice, Field, Key, Text, useSnack } from '@/ui';

const latin = (s: string) => s.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)));

/** The patient's own details (used to fill bookings), above sign-out and account actions. */
export default function PatientProfile() {
  return (
    <AccountScreen tab>
      <ProfileCard />
    </AccountScreen>
  );
}

function ProfileCard() {
  const p = usePalette();
  const q = useQuery({ queryKey: ['me'], queryFn: getMe });
  return <Card>{q.data ? <Form me={q.data} /> : <ActivityIndicator color={p.tint} style={{ padding: 24 }} />}</Card>;
}

function Form({ me }: { me: Me }) {
  const qc = useQueryClient();
  const snack = useSnack((s) => s.show);
  const init = () => ({ nameBn: me.name_bn ?? '', nameEn: me.name_en ?? '', email: me.email ?? '', gender: me.gender, age: me.age != null ? bnDigits(me.age) : '' });
  const [f, setF] = useState(init);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dirty = JSON.stringify(f) !== JSON.stringify(init());
  const emailOk = !f.email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim());

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const saved = await saveMe({
        name_bn: f.nameBn.trim(),
        name_en: f.nameEn.trim(),
        email: f.email.trim() || null,
        gender: f.gender,
        age: f.age ? Number(latin(f.age)) : null,
      });
      qc.setQueryData(['me'], saved);
      // Keep the signed-in name (shown across the app) in step.
      const s = useSession.getState();
      if (s.user) useSession.setState({ user: { ...s.user, nameBn: saved.name_bn ?? '', nameEn: saved.name_en ?? '' } });
      snack({ message: 'সেভ হয়েছে' });
    } catch (e) {
      setError(e instanceof OfflineError ? 'নেট নেই। নেট এলে আবার চেষ্টা করুন' : e instanceof ApiError ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ padding: 16 }}>
      <Text size={15} tone="label2">{`+৮৮০ ${bnDigits(groupLocal(toLocalDigits(me.phone)))}`}</Text>
      <Field label="আপনার নাম" value={f.nameBn} onChange={(v) => setF((x) => ({ ...x, nameBn: v }))} />
      <Field label="ইংরেজিতে নাম" value={f.nameEn} onChange={(v) => setF((x) => ({ ...x, nameEn: v }))} autoCapitalize="words" />
      <Text size={13} weight="semibold" tone="label2" style={{ marginTop: 14, marginBottom: 6 }}>
        মহিলা না পুরুষ
      </Text>
      <Choice<'M' | 'F' | 'O'>
        options={[
          { value: 'F', label: 'মহিলা' },
          { value: 'M', label: 'পুরুষ' },
          { value: 'O', label: 'অন্য' },
        ]}
        value={f.gender}
        onChange={(v) => setF((x) => ({ ...x, gender: v }))}
        clearable
      />
      <Field label="বয়স" value={f.age} onChange={(v) => setF((x) => ({ ...x, age: bnDigits(latin(v).replace(/\D/g, '').slice(0, 3)) }))} keyboardType="number-pad" />
      <Field
        label="ইমেইল (না দিলেও চলবে)"
        value={f.email}
        onChange={(v) => setF((x) => ({ ...x, email: v }))}
        keyboardType="email-address"
        autoCapitalize="none"
        error={!emailOk ? 'ঠিক ইমেইল দিন' : null}
      />
      {error ? (
        <Text size={14} tone="danger" style={{ marginTop: 10 }}>
          {error}
        </Text>
      ) : null}
      {dirty ? <Key label="সেভ করুন" busy={busy} disabled={!emailOk} onPress={save} style={{ marginTop: 16 }} /> : null}
    </View>
  );
}
