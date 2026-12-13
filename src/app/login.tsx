import { useCallback, useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { BackHandler, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View, type TextInputInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OtpError, phoneMeta, sendOtp, verifyOtp, type OtpSent, type Registration, type Role } from '@/api/auth';
import { ApiError, OfflineError } from '@/api/client';
import { login as t } from '@/i18n/strings';
import { groupLocal, isValidBDPhone, toInternationalBDPhone } from '@/lib/phone';
import { deleteItem, getItem, setItem } from '@/state/secure';
import { useSession } from '@/state/session';
import { fonts, usePalette } from '@/theme';
import { Desk, Icon, Key, Lockup, Text, type IconName } from '@/ui';

/**
 * phone → (role, when the number holds two accounts or none) → (details, for
 * a new account) → code. Sign-up details are asked *before* the code goes out,
 * so the code screen stays a single autofill field and the code's short life
 * isn't spent typing a name. Timers come from the server (expires_in_seconds,
 * resend_after_seconds, retry_after_seconds), never a hard-coded guess, and
 * the live code survives the app being killed while the user reads the SMS.
 */

type Step = 'phone' | 'role' | 'details' | 'code';
type RoleMode = 'pick' | 'new';

type Details = { name: string; nameBn: string; bmdc: string; email: string; consentTrue: boolean; consentTerms: boolean };
const EMPTY: Details = { name: '', nameBn: '', bmdc: '', email: '', consentTrue: false, consentTerms: false };

/** A code in flight, persisted so a cold start lands back on the code screen. */
type Progress = {
  local: string;
  role: Role;
  isNew: boolean;
  details: Details;
  /** null when the server didn't say (a cooldown answer only gives the resend wait). */
  expiresAt: number | null;
  resendAt: number;
};
const K_PROGRESS = 'dk.otp';

/** Accept Bangla digits from a Bangla keyboard as well as Latin ones. */
const latin = (s: string) => s.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)));
const hasBangla = (s: string) => /[ঀ-৿]/.test(s);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const secsUntil = (at: number | null, now: number) => (at == null ? 0 : Math.max(0, Math.ceil((at - now) / 1000)));

export default function Login() {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const signIn = useSession((s) => s.signIn);

  const [step, setStep] = useState<Step>('phone');
  const [roleMode, setRoleMode] = useState<RoleMode>('pick');
  const [local, setLocal] = useState('');
  const [role, setRole] = useState<Role>('user');
  const [isNew, setIsNew] = useState(false);
  const [details, setDetails] = useState<Details>(EMPTY);
  const [code, setCode] = useState('');
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [resendAt, setResendAt] = useState(0);
  const [dailyLeft, setDailyLeft] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  /** The server refused a new code because the last one is still good. */
  const [stillValid, setStillValid] = useState(false);
  /** Which account (`local|role`) the live code belongs to. */
  const [codeFor, setCodeFor] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const codeRef = useRef<TextInputInstance>(null);

  const phone = toInternationalBDPhone(local);
  const shownPhone = `+880 ${groupLocal(local)}`;

  // One clock for both countdowns; only ticks on the code screen.
  useEffect(() => {
    if (step !== 'code') return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [step]);

  // Resume a code still in flight (the app may have been killed while the user read the SMS).
  useEffect(() => {
    getItem(K_PROGRESS)
      .then((raw) => {
        if (!raw) return;
        const g = JSON.parse(raw) as Progress;
        const live = Math.max(g.expiresAt ?? 0, g.resendAt) > Date.now();
        if (!live) return void deleteItem(K_PROGRESS);
        setLocal(g.local);
        setRole(g.role);
        setIsNew(g.isNew);
        setDetails(g.details);
        setExpiresAt(g.expiresAt);
        setResendAt(g.resendAt);
        setCodeFor(`${g.local}|${g.role}`);
        setNow(Date.now());
        setStep('code');
      })
      .catch(() => deleteItem(K_PROGRESS));
  }, []);

  const goBack = useCallback(() => {
    setError(null);
    setNotice(null);
    if (step === 'code') setStep(isNew ? 'details' : 'phone');
    else if (step === 'details') setStep(roleMode === 'new' ? 'role' : 'phone');
    else setStep('phone');
  }, [step, isNew, roleMode]);

  // Android back walks the steps instead of closing the app.
  useEffect(() => {
    if (step === 'phone') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      goBack();
      return true;
    });
    return () => sub.remove();
  }, [step, goBack]);

  function startOver() {
    deleteItem(K_PROGRESS);
    setExpiresAt(null);
    setResendAt(0);
    setCodeFor('');
    setCode('');
    setDetails(EMPTY);
    setIsNew(false);
    setNotice(null);
    setStep('phone');
  }

  /** Turn any failure into one plain sentence, moving to the step that can fix it. */
  function explain(e: unknown) {
    if (e instanceof OfflineError) return setError(t.offline);
    if (!(e instanceof ApiError)) return setError(t.serverDown);
    switch (e.code) {
      case OtpError.dailyLimit:
        return setError(t.dailyLimit);
      case OtpError.smsFailed:
        return setError(t.smsFailed);
      case OtpError.badPhone:
        setStep('phone');
        return setError(t.badPhone);
      case OtpError.invalid:
        return setError(t.wrongCode);
      case OtpError.expired:
        // The status line under the boxes already says it; no second red line.
        setExpiresAt(Date.now());
        return;
      case OtpError.noUser:
        startOver();
        return setError(t.startOver);
    }
    if (e.fields && 'bmdc_number' in e.fields) {
      // The form already requires a BMDC number, so the only refusal left is "already registered".
      setStep('details');
      return setError(t.bmdcTaken);
    }
    if (e.status === 429) return setError(t.tooMany);
    if (e.status >= 500) return setError(t.serverDown);
    setError(e.message);
  }

  function remember(g: Progress) {
    setItem(K_PROGRESS, JSON.stringify(g)).catch(() => {});
  }

  /** Ask the server for a code. `nextIsNew` = this account still needs signing up. Resolves true on a fresh code. */
  async function requestCode(r: Role, nextIsNew: boolean, d: Details = details): Promise<boolean> {
    setBusy(true);
    setError(null);
    setNotice(null);
    setStillValid(false);
    try {
      let sent: OtpSent;
      try {
        sent = await sendOtp(phone, r);
      } catch (e) {
        // A code went out a moment ago and is still good: take the user to it.
        if (e instanceof ApiError && e.code === OtpError.cooldown) {
          const wait = Number(e.data?.retry_after_seconds ?? 60);
          const serverSaysNew = e.data?.action === 'registration';
          const g: Progress = { local, role: r, isNew: nextIsNew || serverSaysNew, details: d, expiresAt: null, resendAt: Date.now() + wait * 1000 };
          applyProgress(g);
          if (serverSaysNew && !nextIsNew) {
            setStep('details');
            return false;
          }
          setStillValid(true);
          enterCode();
          return false;
        }
        throw e;
      }
      const serverSaysNew = sent.action === 'registration';
      const g: Progress = {
        local,
        role: r,
        isNew: nextIsNew || serverSaysNew,
        details: d,
        expiresAt: Date.now() + sent.expires_in_seconds * 1000,
        resendAt: Date.now() + sent.resend_after_seconds * 1000,
      };
      applyProgress(g);
      setDailyLeft(sent.daily_remaining ?? null);
      // Meta said "signed up" but the server is registering: get the name first; the code waits (5 min).
      if (serverSaysNew && !nextIsNew) setStep('details');
      else enterCode();
      return true;
    } catch (e) {
      explain(e);
      return false;
    } finally {
      setBusy(false);
    }
  }

  function applyProgress(g: Progress) {
    setRole(g.role);
    setIsNew(g.isNew);
    setExpiresAt(g.expiresAt);
    setResendAt(g.resendAt);
    setCodeFor(`${g.local}|${g.role}`);
    setNow(Date.now());
    remember(g);
  }

  function enterCode() {
    setCode('');
    setStep('code');
    setTimeout(() => codeRef.current?.focus(), 250);
  }

  async function submitPhone() {
    setBusy(true);
    setError(null);
    try {
      const meta = await phoneMeta(phone);
      // Legacy assistant rows report 'doctor_assistant'; they sign in as 'user'.
      const roles = [...new Set(meta.available_roles.map((r) => (r === 'doctor' ? 'doctor' : 'user')))] as Role[];
      if (roles.length !== 1) {
        setRoleMode(roles.length ? 'pick' : 'new');
        setDetails(EMPTY);
        setStep('role');
        return setBusy(false);
      }
      setRoleMode('pick');
      if (meta.is_registered) {
        await requestCode(roles[0], false);
        return;
      }
      // An account that never finished signing up (an abandoned first try).
      openDetails(roles[0]);
      setBusy(false);
    } catch (e) {
      explain(e);
      setBusy(false);
    }
  }

  async function pickRole(r: Role) {
    if (roleMode === 'new') return openDetails(r);
    setBusy(true);
    setError(null);
    try {
      const meta = await phoneMeta(phone, r);
      if (meta.is_registered) {
        await requestCode(r, false);
        return;
      }
      openDetails(r);
      setBusy(false);
    } catch (e) {
      explain(e);
      setBusy(false);
    }
  }

  function openDetails(r: Role) {
    setRole(r);
    setIsNew(true);
    setError(null);
    setStep('details');
  }

  const detailsValid =
    details.name.trim().length > 1 &&
    details.consentTrue &&
    details.consentTerms &&
    (role !== 'doctor' || (details.nameBn.trim().length > 1 && details.bmdc.trim().length > 2)) &&
    (!details.email.trim() || EMAIL.test(details.email.trim()));

  function submitDetails() {
    if (details.email.trim() && !EMAIL.test(details.email.trim())) return setError(t.badEmail);
    // A code for this account is already live (back from the code screen, or the server
    // switched us to sign-up): go straight to it instead of burning another SMS.
    if (codeFor === `${local}|${role}` && Math.max(expiresAt ?? 0, resendAt) > Date.now()) {
      remember({ local, role, isNew: true, details, expiresAt, resendAt });
      return enterCode();
    }
    requestCode(role, true, details);
  }

  function registration(): Registration | undefined {
    if (!isNew) return undefined;
    const name = details.name.trim();
    if (role === 'doctor') {
      return {
        name_en: name,
        name_bn: details.nameBn.trim(),
        bmdc_number: details.bmdc.trim(),
        email: details.email.trim() || undefined,
        consent_info_true: details.consentTrue,
        consent_terms: details.consentTerms,
      };
    }
    // Patients give one name in whatever script they typed; keep a Bangla one as the Bangla name too.
    return { name_en: name, name_bn: hasBangla(name) ? name : undefined, consent_info_true: details.consentTrue, consent_terms: details.consentTerms };
  }

  async function submitCode(value: string) {
    if (busy || value.length !== 4) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const tokens = await verifyOtp(phone, value, role, registration());
      await deleteItem(K_PROGRESS);
      await signIn(tokens, phone);
    } catch (e) {
      explain(e);
      setCode('');
      setBusy(false);
      setTimeout(() => codeRef.current?.focus(), 50);
    }
  }

  async function resend() {
    if (await requestCode(role, isNew)) setNotice(t.resent);
  }

  const left = secsUntil(expiresAt, now);
  const resendIn = secsUntil(resendAt, now);
  const expired = expiresAt != null && left === 0;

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
              <Title style={{ marginTop: 48 }}>{t.title}</Title>
              <Well style={{ marginTop: 24 }}>
                <Text lang="en" size={20} weight="semibold" tone="label2">
                  +880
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
                  accessibilityLabel={t.phoneLabel}
                  returnKeyType="done"
                  onSubmitEditing={() => isValidBDPhone(local) && !busy && submitPhone()}
                  style={{ flex: 1, minWidth: 0, fontFamily: fonts.en.semibold, fontSize: 21, color: p.label, paddingVertical: 0, letterSpacing: 0.5 }}
                />
              </Well>
              {local.length === 10 && !isValidBDPhone(local) ? <ErrorLine text={t.badPhone} /> : <ErrorLine text={error} />}
              <View style={{ flex: 1, minHeight: 24 }} />
              <Key label={t.next} onPress={submitPhone} busy={busy} disabled={!isValidBDPhone(local)} />
              <Text lang="en" size={12.5} tone="label2" align="center" style={{ marginTop: 12 }}>
                {t.terms}
              </Text>
            </>
          ) : step === 'role' ? (
            <>
              <BackLink label={t.changeNumber} onPress={goBack} />
              <Title style={{ marginTop: 24 }}>{roleMode === 'new' ? t.newTitle : t.whichAccount}</Title>
              <Lead>{shownPhone}</Lead>
              <View style={{ gap: 12, marginTop: 28 }}>
                <RoleCard icon="user" title={t.asPatient} onPress={() => pickRole('user')} disabled={busy} />
                <RoleCard icon="stetho" title={t.asDoctor} onPress={() => pickRole('doctor')} disabled={busy} />
              </View>
              <ErrorLine text={error} />
            </>
          ) : step === 'details' ? (
            <>
              <BackLink label={t.back} onPress={goBack} />
              <Title style={{ marginTop: 24 }}>{role === 'doctor' ? t.aboutDoctor : t.aboutYou}</Title>
              {role === 'doctor' ? (
                <>
                  <Field label={t.nameEn} value={details.name} onChange={(v) => setDetails({ ...details, name: v })} placeholder={t.nameEnPlaceholder} autoCapitalize="words" textContentType="name" autoFocus />
                  <Field label={t.nameBn} value={details.nameBn} onChange={(v) => setDetails({ ...details, nameBn: v })} placeholder={t.nameBnPlaceholder} />
                  <Field label={t.bmdc} value={details.bmdc} onChange={(v) => setDetails({ ...details, bmdc: v.toUpperCase() })} placeholder={t.bmdcPlaceholder} autoCapitalize="characters" />
                  <Field
                    label={t.email}
                    value={details.email}
                    onChange={(v) => setDetails({ ...details, email: v.trim() })}
                    placeholder={t.emailPlaceholder}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    textContentType="emailAddress"
                    onBlur={() => setEmailTouched(true)}
                    error={emailTouched && details.email && !EMAIL.test(details.email) ? t.badEmail : null}
                  />
                </>
              ) : (
                <Field label={t.name} value={details.name} onChange={(v) => setDetails({ ...details, name: v })} placeholder={t.namePlaceholder} autoCapitalize="words" textContentType="name" autoFocus />
              )}
              <View style={{ gap: 4, marginTop: 20 }}>
                <Check label={t.consentTrue} on={details.consentTrue} onToggle={() => setDetails({ ...details, consentTrue: !details.consentTrue })} />
                <Check label={t.consentTerms} on={details.consentTerms} onToggle={() => setDetails({ ...details, consentTerms: !details.consentTerms })} />
              </View>
              <ErrorLine text={error} />
              <View style={{ flex: 1, minHeight: 24 }} />
              <Key label={t.sendCode} onPress={submitDetails} busy={busy} disabled={!detailsValid} />
            </>
          ) : (
            <>
              <BackLink label={isNew ? t.back : t.changeNumber} onPress={goBack} />
              <Title style={{ marginTop: 24 }}>{t.codeTitle}</Title>
              <Lead>{stillValid ? t.codeStillValid(shownPhone) : t.codeSent(shownPhone)}</Lead>
              <Pressable onPress={() => codeRef.current?.focus()} style={{ flexDirection: 'row', gap: 12, marginTop: 28 }} accessibilityLabel="Code">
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
                      opacity: expired ? 0.55 : 1,
                      boxShadow: `${p.shadow.well}${i === code.length && !busy ? `, inset 0 0 0 2px ${error ? p.danger : p.tint}` : ''}`,
                    }}
                  >
                    <Text lang="en" display size={30}>
                      {code[i] ?? ''}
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
                editable={!busy}
                style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }}
                accessibilityLabel="4-digit code"
              />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14 }}>
                {expiresAt != null && !busy ? <Icon name="clock" size={15} color={expired ? p.danger : p.label2} /> : null}
                <Text lang="en" size={14} tone={busy ? 'tint' : expired ? 'danger' : 'label2'} accessibilityLiveRegion="polite">
                  {busy ? t.checking : expired ? t.expired : expiresAt != null ? t.validFor(mmss(left)) : ''}
                </Text>
              </View>
              {notice ? (
                <Text lang="en" size={14} tone="ok" style={{ marginTop: 6 }}>
                  {notice}
                </Text>
              ) : null}
              <ErrorLine text={error} />
              <View style={{ flex: 1, minHeight: 24 }} />
              {dailyLeft != null && dailyLeft <= 3 ? (
                <Text lang="en" size={13} tone="label2" align="center" style={{ marginBottom: 10 }}>
                  {t.dailyLeft(dailyLeft)}
                </Text>
              ) : null}
              <Key label={isNew ? t.submitRegister : t.submitCode} onPress={() => submitCode(code)} busy={busy} disabled={code.length !== 4 || expired} />
              <View style={{ marginTop: 12, minHeight: 52, justifyContent: 'center' }}>
                {resendIn > 0 ? (
                  <Text lang="en" size={14} tone="label2" align="center">
                    {t.resendWait(mmss(resendIn))}
                  </Text>
                ) : (
                  <Key label={t.resend} variant="tonal" onPress={resend} disabled={busy} />
                )}
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Desk>
  );
}

function Title({ children, style }: { children: string; style?: object }) {
  return (
    <Text lang="en" display size={28} style={style} accessibilityRole="header">
      {children}
    </Text>
  );
}

function Lead({ children }: { children: string }) {
  return (
    <Text lang="en" size={15.5} tone="label2" style={{ marginTop: 8 }}>
      {children}
    </Text>
  );
}

function Well({ children, style }: { children: ReactNode; style?: object }) {
  const p = usePalette();
  return (
    <View
      style={[
        { height: 60, borderRadius: 14, backgroundColor: p.surface, boxShadow: p.shadow.well, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 10 },
        style,
      ]}
    >
      {children}
    </View>
  );
}

function Field({
  label,
  value,
  onChange,
  error,
  ...input
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string | null;
} & Pick<ComponentProps<typeof TextInput>, 'placeholder' | 'keyboardType' | 'autoCapitalize' | 'textContentType' | 'autoFocus' | 'onBlur'>) {
  const p = usePalette();
  return (
    <View style={{ marginTop: 18 }}>
      <Text lang="en" size={13.5} weight="semibold" tone="label2" style={{ marginBottom: 8, paddingHorizontal: 2 }}>
        {label}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholderTextColor={p.label3}
        autoCorrect={false}
        accessibilityLabel={label}
        style={{
          height: 54,
          borderRadius: 14,
          backgroundColor: p.surface,
          boxShadow: error ? `${p.shadow.well}, inset 0 0 0 1.5px ${p.danger}` : p.shadow.well,
          paddingHorizontal: 14,
          fontFamily: hasBangla(value || String(input.placeholder ?? '')) ? fonts.bn.medium : fonts.en.medium,
          fontSize: 17,
          color: p.label,
        }}
        {...input}
      />
      {error ? (
        <Text lang="en" size={13} tone="danger" style={{ marginTop: 6, paddingHorizontal: 2 }}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

function Check({ label, on, onToggle }: { label: string; on: boolean; onToggle: () => void }) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      onPress={onToggle}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 }}
    >
      <View
        style={{
          width: 26,
          height: 26,
          borderRadius: 8,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: on ? p.tint : p.surface,
          boxShadow: on ? p.shadow.liftSm : p.shadow.well,
        }}
      >
        {on ? <Icon name="check" size={17} color={p.onTint} /> : null}
      </View>
      <Text lang="en" size={15} style={{ flex: 1 }}>
        {label}
      </Text>
    </Pressable>
  );
}

function RoleCard({ icon, title, sub, onPress, disabled }: { icon: IconName; title: string; sub?: string; onPress: () => void; disabled?: boolean }) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={sub ? `${title}, ${sub}` : title}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        minHeight: sub ? 76 : 60,
        paddingHorizontal: 16,
        borderRadius: 18,
        backgroundColor: p.surface,
        boxShadow: pressed ? p.shadow.well : p.shadow.liftSm,
        opacity: disabled ? 0.6 : 1,
      })}
    >
      <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: p.tintSoft, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={22} color={p.onTintSoft} />
      </View>
      <View style={{ flex: 1 }}>
        <Text lang="en" size={17} weight="semibold">
          {title}
        </Text>
        {sub ? (
          <Text lang="en" size={13.5} tone="label2">
            {sub}
          </Text>
        ) : null}
      </View>
      <Icon name="cr" size={18} color={p.label3} />
    </Pressable>
  );
}

function BackLink({ label, onPress }: { label: string; onPress: () => void }) {
  const p = usePalette();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', minHeight: 44 }}>
      <Icon name="cl" size={18} color={p.tint} />
      <Text lang="en" size={15} weight="semibold" tone="tint">
        {label}
      </Text>
    </Pressable>
  );
}

function ErrorLine({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <Text lang="en" size={14} tone="danger" style={{ marginTop: 10 }} accessibilityLiveRegion="assertive">
      {text}
    </Text>
  );
}
