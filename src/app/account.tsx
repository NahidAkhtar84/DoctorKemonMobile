import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import Constants from 'expo-constants';

import { phoneMeta } from '@/api/auth';
import { OfflineError } from '@/api/client';
import { num } from '@/i18n/format';
import { account } from '@/i18n/strings';
import { groupLocal, toLocalDigits } from '@/lib/phone';
import { deleteAccount, signOutEverywhere, switchAccount } from '@/state/account';
import { useSession } from '@/state/session';
import { useLang, usePalette } from '@/theme';
import { ask, BackHeader, Card, Desk, Groove, HomeHeader, Icon, Row, Text, type IconName } from '@/ui';

/** Who is signed in, the twin account on the same phone, sign out, and delete. */
export default function Account() {
  return <AccountScreen />;
}

/** Also mounted as the assistant's and patient's Account/Profile tab (`tab`): no back key there. */
export function AccountScreen({ tab, children }: { tab?: boolean; children?: React.ReactNode }) {
  const p = usePalette();
  const router = useRouter();
  const lang = useLang();
  const t = account[lang];
  const user = useSession((s) => s.user);
  const [busy, setBusy] = useState(false);

  // A doctor can always open a patient account (it is created on the spot);
  // a patient can switch only if this phone already has a doctor account.
  const meta = useQuery({ queryKey: ['phone-meta', user?.phone], queryFn: () => phoneMeta(user!.phone), enabled: user?.kind === 'patient' });
  const canSwitch = user?.kind === 'doctor' || (user?.kind === 'patient' && !!meta.data?.available_roles.includes('doctor'));
  const target = user?.kind === 'doctor' ? t.patientRole : t.doctorRole;

  const fail = (e: unknown) => ask(e instanceof OfflineError ? (lang === 'en' ? 'You are offline.' : 'নেট নেই।') : e instanceof Error ? e.message : String(e));

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    try {
      await fn();
      router.replace('/');
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }

  const confirm = (title: string, body: string | undefined, yes: string, fn: () => Promise<void>) => {
    ask(title, body, [
      { label: yes, style: 'destructive', onPress: () => void run(fn) },
      { label: t.cancel, style: 'cancel' },
    ]);
  };

  const name = (lang === 'en' ? user?.nameEn || user?.nameBn : user?.nameBn || user?.nameEn) || '';
  const phone = user ? `+${num('880', lang)} ${num(groupLocal(toLocalDigits(user.phone)), lang)}` : '';
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <Desk>
      {tab ? <HomeHeader title={t.title} /> : <BackHeader title={t.title} onBack={back} backLabel={t.back} />}
      <ScrollView contentContainerStyle={{ paddingTop: 8, paddingBottom: 40, gap: 18 }} keyboardShouldPersistTaps="handled">
        {children ?? (
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 }}>
            <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: p.tintSoft, boxShadow: p.shadow.well, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={user?.kind === 'doctor' ? 'stetho' : 'user'} color={p.onTintSoft} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              {name ? (
                <Text size={18} weight="semibold" numberOfLines={1}>
                  {name}
                </Text>
              ) : null}
              <Text size={15} tone="label2">
                {phone}
              </Text>
            </View>
          </View>
        </Card>
        )}

        {canSwitch ? (
          <Card>
            <Action icon="swap" title={t.switchTo(target)} meta={t.switchHint} disabled={busy} onPress={() => run(switchAccount)} />
          </Card>
        ) : null}

        <Card>
          <Action icon="logout" title={t.signOut} disabled={busy} onPress={() => confirm(t.signOutQ, undefined, t.signOut, signOutEverywhere)} />
          <Groove inset={62} />
          <Action icon="trash" title={t.deleteTitle} danger disabled={busy} onPress={() => confirm(t.deleteQ, t.deleteBody, t.deleteYes, () => deleteAccount())} />
        </Card>

        <Text size={12.5} tone="label3" align="center">
          {t.version(num(Constants.expoConfig?.version ?? '1.0.0', lang))}
        </Text>
      </ScrollView>
    </Desk>
  );
}

function Action({ icon, title, meta, danger, disabled, onPress }: { icon: IconName; title: string; meta?: string; danger?: boolean; disabled?: boolean; onPress: () => void }) {
  const p = usePalette();
  return (
    <Row
      onPress={disabled ? undefined : onPress}
      leading={
        <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: danger ? p.dangerSoft : p.surface2, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={icon} size={19} color={danger ? p.danger : p.tint} />
        </View>
      }
      title={title}
      meta={meta}
    />
  );
}
