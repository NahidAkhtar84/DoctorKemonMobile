import { useEffect, useRef, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View, type TextInputInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { phoneMeta, sendOtp, verifyOtp, type Role } from '@/api/auth';
import { ApiError, OfflineError } from '@/api/client';
import { bnDigits } from '@/i18n/format';
import { login as t } from '@/i18n/strings';
import { groupLocal, isValidBDPhone, toInternationalBDPhone } from '@/lib/phone';
import { useSession } from '@/state/session';
import { fonts, usePalette } from '@/theme';
import { Desk, Icon, Key, Lockup, Text } from '@/ui';

type Step = 'phone' | 'role' | 'code';

/** Accept Bangla digits from a Bangla keyboard as well as Latin ones. */
const latin = (s: string) => s.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)));

const RESEND_SECONDS = 60;

export default function Login() {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const signIn = useSession((s) => s.signIn);
  const [step, setStep] = useState<Step>('phone');
  const [local, setLocal] = useState('');
  const [role, setRole] = useState<Role>('user');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wait, setWait] = useState(0);
  const codeRef = useRef<TextInputInstance>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  const phone = toInternationalBDPhone(local);

  const fail = (e: unknown) => {
    if (e instanceof OfflineError) setError(t.offline);
    else if (e instanceof ApiError) setError(e.message);
    else setError(String(e));
  };

  async function requestCode(r: Role) {
    setBusy(true);
    setError(null);
    try {
      await sendOtp(phone, r);
      setRole(r);
      setCode('');
      setStep('code');
      setWait(RESEND_SECONDS);
      setTimeout(() => codeRef.current?.focus(), 250);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }

  async function submitPhone() {
    setBusy(true);
    setError(null);
    try {
      const meta = await phoneMeta(phone);
      const roles = meta?.available_roles ?? [];
      if (roles.includes('doctor') && roles.includes('user')) {
        setStep('role');
        setBusy(false);
        return;
      }
      await requestCode(roles.includes('doctor') ? 'doctor' : 'user');
    } catch (e) {
      fail(e);
      setBusy(false);
    }
  }

  async function submitCode(value: string) {
    setBusy(true);
    setError(null);
    try {
      const tokens = await verifyOtp(phone, value, role);
      await signIn(tokens, phone);
    } catch (e) {
      if (e instanceof ApiError && e.fields && 'bmdc_number' in e.fields) setError(t.doctorNotRegistered);
      else if (e instanceof ApiError && e.status === 400) setError(t.wrongCode);
      else fail(e);
      setCode('');
      setBusy(false);
    }
  }

  const mmss = `${Math.floor(wait / 60)}:${String(wait % 60).padStart(2, '0')}`;

  return (
    <Desk>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 20, paddingHorizontal: 24 }}
        >
          {step === 'phone' ? (
            <>
              <Lockup size={34} />
              <Text lang="bn" display size={28} style={{ marginTop: 40 }} accessibilityRole="header">
                {t.title}
              </Text>
              <Text lang="bn" size={15.5} tone="label2" style={{ marginTop: 8 }}>
                {t.lead}
              </Text>
              <Well>
                <Text lang="bn" size={20} weight="semibold" tone="label2">
                  +৮৮০
                </Text>
                <TextInput
                  value={groupLocal(local)}
                  onChangeText={(v) => {
                    const digits = latin(v).replace(/\D/g, '');
                    // A pasted full number keeps its last 10 digits.
                    setLocal(digits.length > 10 ? digits.slice(-10) : digits.replace(/^0/, ''));
                    setError(null);
                  }}
                  placeholder={t.phonePlaceholder}
                  placeholderTextColor={p.label3}
                  keyboardType="phone-pad"
                  textContentType="telephoneNumber"
                  autoComplete="tel"
                  autoFocus
                  accessibilityLabel="ফোন নম্বর"
                  returnKeyType="done"
                  onSubmitEditing={() => isValidBDPhone(local) && submitPhone()}
                  style={{ flex: 1, fontFamily: fonts.bn.semibold, fontSize: 22, color: p.label, paddingVertical: 0, letterSpacing: 0.5 }}
                />
              </Well>
              <ErrorLine text={error} />
              <View style={{ flex: 1, minHeight: 24 }} />
              <Key label={t.sendCode} onPress={submitPhone} busy={busy} disabled={!isValidBDPhone(local)} />
              <Text lang="bn" size={12.5} tone="label2" align="center" style={{ marginTop: 12 }}>
                {t.terms}
              </Text>
            </>
          ) : step === 'role' ? (
            <>
              <BackLink onPress={() => setStep('phone')} />
              <Text lang="bn" display size={28} style={{ marginTop: 24 }} accessibilityRole="header">
                {t.whichAccount}
              </Text>
              <Text lang="bn" size={15.5} tone="label2" style={{ marginTop: 8 }}>
                {t.whichAccountLead}
              </Text>
              <View style={{ gap: 12, marginTop: 28 }}>
                <Key label={t.asPatient} variant="tonal" onPress={() => requestCode('user')} disabled={busy} />
                <Key label={t.asDoctor} variant="tonal" onPress={() => requestCode('doctor')} disabled={busy} />
              </View>
              <ErrorLine text={error} />
            </>
          ) : (
            <>
              <BackLink onPress={() => setStep('phone')} />
              <Text lang="bn" display size={28} style={{ marginTop: 24 }} accessibilityRole="header">
                {t.codeTitle}
              </Text>
              <Text lang="bn" size={15.5} tone="label2" style={{ marginTop: 8 }}>
                {t.codeSent(bnDigits(groupLocal(local)))}
              </Text>
              <Pressable onPress={() => codeRef.current?.focus()} style={{ flexDirection: 'row', gap: 12, marginTop: 28 }} accessibilityLabel="কোড">
                {[0, 1, 2, 3].map((i) => (
                  <View
                    key={i}
                    style={{
                      width: 64,
                      height: 70,
                      borderRadius: 14,
                      backgroundColor: p.surface,
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: `${p.shadow.well}${i === code.length ? `, inset 0 0 0 2px ${p.tint}` : ''}`,
                    }}
                  >
                    <Text lang="bn" display size={30}>
                      {code[i] ? bnDigits(code[i]) : ''}
                    </Text>
                  </View>
                ))}
              </Pressable>
              {/* The real input: invisible, carries SMS autofill (iOS oneTimeCode, Android sms-otp). */}
              <TextInput
                ref={codeRef}
                value={code}
                onChangeText={(v) => {
                  const d = latin(v).replace(/\D/g, '').slice(0, 4);
                  setCode(d);
                  setError(null);
                  if (d.length === 4) submitCode(d);
                }}
                keyboardType="number-pad"
                textContentType="oneTimeCode"
                autoComplete="sms-otp"
                maxLength={4}
                autoFocus
                caretHidden
                style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }}
                accessibilityLabel="৪ ডিজিটের কোড"
              />
              <Text lang="bn" size={14} tone={busy ? 'ok' : 'label2'} style={{ marginTop: 14 }}>
                {busy ? t.matched : t.autofill}
              </Text>
              <ErrorLine text={error} />
              <View style={{ flex: 1, minHeight: 24 }} />
              {wait > 0 ? (
                <Text lang="bn" size={14} tone="label2" align="center">
                  {t.resendWait(bnDigits(mmss))}
                </Text>
              ) : (
                <Key label={t.resend} variant="tonal" onPress={() => requestCode(role)} disabled={busy} />
              )}
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Desk>
  );
}

function Well({ children }: { children: ReactNode }) {
  const p = usePalette();
  return (
    <View
      style={{
        marginTop: 28,
        height: 60,
        borderRadius: 14,
        backgroundColor: p.surface,
        boxShadow: p.shadow.well,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        gap: 10,
      }}
    >
      {children}
    </View>
  );
}

function BackLink({ onPress }: { onPress: () => void }) {
  const p = usePalette();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', minHeight: 44 }}>
      <Icon name="cl" size={18} color={p.tint} />
      <Text lang="bn" size={15} weight="semibold" tone="tint">
        {t.changeNumber}
      </Text>
    </Pressable>
  );
}

function ErrorLine({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <Text lang="bn" size={14} tone="danger" style={{ marginTop: 10 }} accessibilityLiveRegion="assertive">
      {text}
    </Text>
  );
}
