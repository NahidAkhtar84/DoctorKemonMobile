import { useCallback, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';

import { ApiError, OfflineError } from '@/api/client';
import { createAppointment, searchPatients, type Appointment, type PatientSuggestion } from '@/api/scheduling';
import { num } from '@/i18n/format';
import { addPatientEn, assistant } from '@/i18n/strings';
import { groupLocal, isValidBDPhone, toInternationalBDPhone, toLocalDigits } from '@/lib/phone';
import { fonts, useLang, usePalette } from '@/theme';
import { ask, Card, Icon, Key, Text } from '@/ui';

const latin = (s: string) => s.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)));

type Props = {
  visible: boolean;
  onClose: () => void;
  chamberId: string;
  date: string;
  /** Next serial as the list shows it (max + 1); the server assigns the real one. */
  nextSerial: number;
  onAdded: (a: Appointment) => void;
};

/**
 * Walk-in booking at the desk. Phone first: a past patient's name, gender and
 * age fill in from their last visit. The server assigns the serial, fee and
 * new/returning flag, so the sheet asks nothing it would overrule.
 */
export function AddPatientSheet(props: Props) {
  return (
    <Modal
      visible={props.visible}
      animationType="slide"
      presentationStyle={Platform.OS === 'ios' ? 'pageSheet' : 'fullScreen'}
      onRequestClose={props.onClose}
      accessibilityViewIsModal
    >
      {/* Mounted only while open, so every open starts with an empty form. */}
      {props.visible ? <SheetBody {...props} /> : null}
    </Modal>
  );
}

function SheetBody({ onClose, chamberId, date, nextSerial, onAdded }: Props) {
  const lang = useLang();
  const bn = lang === 'bn';
  const t = bn ? { ...assistant.add, years: assistant.years, offline: assistant.offline } : addPatientEn;
  const bnDigits = (v: string | number) => num(v, lang);
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const [local, setLocal] = useState('');
  const [name, setName] = useState('');
  const [gender, setGender] = useState<'M' | 'F' | ''>('');
  const [age, setAge] = useState('');
  const [picked, setPicked] = useState<PatientSuggestion | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const phone = toInternationalBDPhone(local);
  const prefix = local.length >= 3 ? `+880${local}` : '';
  const suggestions = useQuery({
    queryKey: ['patient-search', chamberId, prefix],
    queryFn: () => searchPatients(prefix, chamberId),
    enabled: !!prefix && !picked,
    staleTime: 60_000,
  });

  const apply = useCallback((s: PatientSuggestion) => {
    setPicked(s);
    setLocal(toLocalDigits(s.phone));
    if (s.name) setName(s.name);
    if (s.gender === 'M' || s.gender === 'F') setGender(s.gender);
    if (s.age_years != null) setAge(String(s.age_years));
  }, []);

  const list = suggestions.data ?? [];

  const ageNum = age ? Number(age) : null;
  const valid = isValidBDPhone(local) && name.trim().length > 0 && (ageNum === null || (ageNum >= 0 && ageNum <= 120));

  async function submit(confirmInactive = false) {
    setBusy(true);
    setError(null);
    try {
      const a = await createAppointment(chamberId, {
        appointment_date: date,
        patient_name: name.trim(),
        patient_phone: phone,
        patient_gender: gender,
        patient_age: ageNum,
        confirm_inactive_day: confirmInactive || undefined,
      });
      onAdded(a);
      onClose();
    } catch (e) {
      setBusy(false);
      if (e instanceof ApiError && e.code === 'inactive_chamber_day') {
        ask(t.inactiveTitle, t.inactiveBody, [
          { label: t.inactiveYes, onPress: () => submit(true) },
          { label: t.cancel, style: 'cancel' },
        ]);
        return;
      }
      setError(e instanceof OfflineError ? t.offline : e instanceof Error ? e.message : String(e));
    }
  }

  const ios = Platform.OS === 'ios';
  const field = {
    height: 54,
    borderRadius: 14,
    backgroundColor: p.surface,
    boxShadow: p.shadow.well,
    paddingHorizontal: 14,
    fontFamily: fonts.bn.medium,
    fontSize: 17,
    color: p.label,
  } as const;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: p.bg }} behavior={ios ? 'padding' : undefined}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: ios ? 14 : insets.top + 8,
          paddingHorizontal: 12,
          paddingBottom: 8,
        }}
      >
        {ios ? (
          <Pressable
            accessibilityRole="button"
            onPress={onClose}
            hitSlop={8}
            style={{ minWidth: 60, minHeight: 44, justifyContent: 'center' }}
          >
            <Text size={16} tone="tint">
              {t.cancel}
            </Text>
          </Pressable>
        ) : null}
        <Text size={17} weight="semibold" accessibilityRole="header" style={{ flex: ios ? 0 : 1, paddingLeft: ios ? 0 : 8 }}>
          {t.title}
        </Text>
        {ios ? (
          <View style={{ minWidth: 60 }} />
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.close}
            onPress={onClose}
            hitSlop={8}
            style={{
              width: 44,
              height: 44,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name="x" color={p.label} />
          </Pressable>
        )}
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingTop: 8 }}>
        <Label>{t.phone}</Label>
        <View
          style={[
            field,
            {
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              paddingRight: 4,
            },
          ]}
        >
          <Text size={17} weight="semibold" tone="label2">
            +৮৮০
          </Text>
          <TextInput
            value={groupLocal(local)}
            onChangeText={(v) => {
              const d = latin(v).replace(/\D/g, '');
              setLocal(d.length > 10 ? d.slice(-10) : d.replace(/^0/, ''));
              setPicked(null);
              setError(null);
            }}
            placeholder="১৭XX XXXXXX"
            placeholderTextColor={p.label3}
            keyboardType="phone-pad"
            autoFocus
            accessibilityLabel={t.phone}
            style={{
              flex: 1,
              minWidth: 0,
              fontFamily: fonts.bn.semibold,
              fontSize: 19,
              color: p.label,
              paddingVertical: 0,
            }}
          />
          {local ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="মুছুন"
              onPress={() => {
                setLocal('');
                setPicked(null);
              }}
              style={{
                width: 44,
                height: 44,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon name="x" size={18} color={p.label3} />
            </Pressable>
          ) : null}
        </View>

        {picked?.name ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              marginTop: 10,
              paddingHorizontal: 2,
            }}
          >
            <Icon name="check" size={16} color={p.tint} />
            <Text size={14} weight="semibold" tone="tint">
              {t.match(picked.name)}
            </Text>
          </View>
        ) : list.length && !picked ? (
          <Card style={{ marginHorizontal: 0, marginTop: 10 }}>
            {list.slice(0, 5).map((s, i) => (
              <Pressable
                key={s.phone}
                accessibilityRole="button"
                onPress={() => apply(s)}
                style={({ pressed }) => ({
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  minHeight: 52,
                  borderTopWidth: i ? 1 : 0,
                  borderTopColor: p.sep,
                  boxShadow: pressed ? p.shadow.well : undefined,
                })}
              >
                <Text size={15.5} weight="semibold" numberOfLines={1}>
                  {s.name || bnDigits(groupLocal(toLocalDigits(s.phone)))}
                </Text>
                <Text size={13} tone="label2" numberOfLines={1}>
                  {[
                    `${bn ? '+৮৮০' : '+880'} ${bnDigits(groupLocal(toLocalDigits(s.phone)))}`,
                    s.gender === 'F' ? t.female : s.gender === 'M' ? t.male : null,
                    s.age_years != null ? t.years(bnDigits(s.age_years)) : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              </Pressable>
            ))}
          </Card>
        ) : (
          <Text size={13} tone="label2" style={{ marginTop: 8, paddingHorizontal: 2 }}>
            {t.hint}
          </Text>
        )}

        <Label>{t.name}</Label>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder={t.namePlaceholder}
          placeholderTextColor={p.label3}
          autoCapitalize="words"
          autoComplete="off"
          accessibilityLabel={t.name}
          style={field}
        />

        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1.4 }}>
            <Label>{t.gender}</Label>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {(
                [
                  ['F', t.female],
                  ['M', t.male],
                ] as const
              ).map(([k, l]) => {
                const on = gender === k;
                return (
                  <Pressable
                    key={k}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}
                    onPress={() => setGender(on ? '' : k)}
                    style={{
                      flex: 1,
                      height: 54,
                      borderRadius: 14,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: on ? p.tintSoft : p.surface,
                      boxShadow: on ? `${p.shadow.well}, inset 0 0 0 1.5px ${p.tint}` : p.shadow.liftSm,
                    }}
                  >
                    <Text size={15.5} weight={on ? 'semibold' : 'medium'} color={on ? p.onTintSoft : p.label}>
                      {l}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <View style={{ flex: 1 }}>
            <Label>{t.age}</Label>
            <TextInput
              value={age ? bnDigits(age) : ''}
              onChangeText={(v) => setAge(latin(v).replace(/\D/g, '').slice(0, 3))}
              placeholder={t.agePlaceholder}
              placeholderTextColor={p.label3}
              keyboardType="number-pad"
              accessibilityLabel={t.age}
              style={field}
            />
          </View>
        </View>

        {error ? (
          <Text size={14} tone="danger" style={{ marginTop: 14 }} accessibilityLiveRegion="assertive">
            {error}
          </Text>
        ) : null}
      </ScrollView>

      <View
        style={{
          paddingHorizontal: 16,
          paddingTop: 10,
          paddingBottom: insets.bottom + 12,
          borderTopWidth: 1,
          borderTopColor: p.sep,
          backgroundColor: p.bg,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 10,
            paddingHorizontal: 4,
          }}
        >
          <Text size={14.5} tone="label2">
            {t.serialWillBe}
          </Text>
          <Text display size={22}>
            {bnDigits(nextSerial)}
          </Text>
        </View>
        <Key label={t.submit(bnDigits(nextSerial))} onPress={() => submit()} disabled={!valid} busy={busy} />
      </View>
    </KeyboardAvoidingView>
  );
}

function Label({ children }: { children: string }) {
  return (
    <Text size={13.5} weight="semibold" tone="label2" style={{ marginTop: 18, marginBottom: 8, paddingHorizontal: 2 }}>
      {children}
    </Text>
  );
}
