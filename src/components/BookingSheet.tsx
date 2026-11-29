import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApiError, OfflineError } from '@/api/client';
import { bookSerial, nextSessionDates, type Chamber, type BookingResult } from '@/api/doctors';
import { bnDigits, dayPossessiveBn } from '@/i18n/format';
import { patient } from '@/i18n/strings';
import { groupLocal, isValidBDPhone, toInternationalBDPhone } from '@/lib/phone';
import { useSession } from '@/state/session';
import { fonts, usePalette } from '@/theme';
import { Card, Icon, Key, Text } from '@/ui';
import { DateChips } from './DateChips';

const t = patient.booking;
const latin = (s: string) => s.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)));

type Props = {
  visible: boolean;
  onClose: () => void;
  doctorName: string;
  chamber: Chamber;
  onBooked: (r: BookingResult, forSelf: boolean, name: string) => void;
};

export function BookingSheet(props: Props) {
  return (
    <Modal
      visible={props.visible}
      animationType="slide"
      presentationStyle={Platform.OS === 'ios' ? 'pageSheet' : 'fullScreen'}
      onRequestClose={props.onClose}
    >
      {props.visible ? <Body {...props} /> : null}
    </Modal>
  );
}

function Body({ onClose, doctorName, chamber, onBooked }: Props) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const user = useSession((s) => s.user);
  const myName = user?.nameBn || user?.nameEn || '';
  const dates = useMemo(() => nextSessionDates(chamber.visiting_info), [chamber.visiting_info]);
  const [date, setDate] = useState(dates[0] ?? '');
  const [forSelf, setForSelf] = useState(true);
  const [name, setName] = useState('');
  const [local, setLocal] = useState('');
  const [gender, setGender] = useState<'M' | 'F' | ''>('');
  const [age, setAge] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const needsOwnName = forSelf && !myName;
  const patientName = forSelf ? myName || name.trim() : name.trim();
  const phone = forSelf ? (user?.phone ?? '') : toInternationalBDPhone(local);
  const valid = !!date && !!patientName && (forSelf || isValidBDPhone(local));

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const r = await bookSerial(chamber.id, {
        appointment_date: date,
        patient_name: patientName,
        patient_phone: phone,
        patient_gender: forSelf ? undefined : gender,
        patient_age: !forSelf && age ? Number(age) : null,
      });
      onBooked(r, forSelf, patientName);
      onClose();
    } catch (e) {
      setBusy(false);
      setError(e instanceof OfflineError ? 'নেট নেই। নেট এলে আবার চেষ্টা করুন' : e instanceof ApiError || e instanceof Error ? e.message : String(e));
    }
  }

  const ios = Platform.OS === 'ios';
  const field = {
    height: 52,
    borderRadius: 14,
    backgroundColor: p.surface,
    boxShadow: p.shadow.well,
    paddingHorizontal: 14,
    fontFamily: fonts.bn.medium,
    fontSize: 16.5,
    color: p.label,
  } as const;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: p.bg }} behavior={ios ? 'padding' : undefined}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: ios ? 14 : insets.top + 8, paddingHorizontal: 12, paddingBottom: 8 }}>
        {ios ? (
          <Pressable accessibilityRole="button" onPress={onClose} hitSlop={8} style={{ minWidth: 60, minHeight: 44, justifyContent: 'center' }}>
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
          <Pressable accessibilityRole="button" accessibilityLabel={t.close} onPress={onClose} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="x" color={p.label} />
          </Pressable>
        )}
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingTop: 4 }}>
        <Card style={{ marginHorizontal: 0 }}>
          <View style={{ padding: 14 }}>
            <Text size={16} weight="semibold">
              {doctorName}
            </Text>
            <Text size={13.5} tone="label2">
              {[chamber.health_care_facility?.name_bn || chamber.chamber_name, chamber.city?.name_bn || chamber.district?.name_bn].filter(Boolean).join(', ')}
            </Text>
          </View>
        </Card>

        <Label>{t.when}</Label>
        <DateChips dates={dates} value={date} onChange={setDate} />
        <Text size={13} tone="label2" style={{ marginTop: 6, paddingHorizontal: 2 }}>
          {t.dateHint}
        </Text>

        <Label>{t.forWhom}</Label>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {(
            [
              [true, myName ? t.me(myName) : t.meNoName],
              [false, t.other],
            ] as const
          ).map(([v, l]) => {
            const on = forSelf === v;
            return (
              <Pressable
                key={String(v)}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                onPress={() => setForSelf(v)}
                style={{
                  flex: 1,
                  minHeight: 52,
                  paddingHorizontal: 10,
                  borderRadius: 14,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: on ? p.tintSoft : p.surface,
                  boxShadow: on ? `${p.shadow.well}, inset 0 0 0 1.5px ${p.tint}` : p.shadow.liftSm,
                }}
              >
                <Text size={15} weight={on ? 'semibold' : 'medium'} color={on ? p.onTintSoft : p.label} numberOfLines={1}>
                  {l}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {needsOwnName || !forSelf ? (
          <>
            <Label>{t.name}</Label>
            <TextInput value={name} onChangeText={setName} placeholder="নাম লিখুন" placeholderTextColor={p.label3} accessibilityLabel={t.name} style={field} />
          </>
        ) : null}
        {!forSelf ? (
          <>
            <Label>{t.phone}</Label>
            <View style={[field, { flexDirection: 'row', alignItems: 'center', gap: 10 }]}>
              <Text size={16} weight="semibold" tone="label2">
                +৮৮০
              </Text>
              <TextInput
                value={groupLocal(local)}
                onChangeText={(v) => {
                  const d = latin(v).replace(/\D/g, '');
                  setLocal(d.length > 10 ? d.slice(-10) : d.replace(/^0/, ''));
                }}
                placeholder="১৭XX XXXXXX"
                placeholderTextColor={p.label3}
                keyboardType="phone-pad"
                accessibilityLabel={t.phone}
                style={{ flex: 1, minWidth: 0, fontFamily: fonts.bn.semibold, fontSize: 17, color: p.label, paddingVertical: 0 }}
              />
            </View>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1.4 }}>
                <Label>মহিলা না পুরুষ</Label>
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
                          height: 52,
                          borderRadius: 14,
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: on ? p.tintSoft : p.surface,
                          boxShadow: on ? `${p.shadow.well}, inset 0 0 0 1.5px ${p.tint}` : p.shadow.liftSm,
                        }}
                      >
                        <Text size={15} weight={on ? 'semibold' : 'medium'} color={on ? p.onTintSoft : p.label}>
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
                  placeholder="বছর"
                  placeholderTextColor={p.label3}
                  keyboardType="number-pad"
                  accessibilityLabel={t.age}
                  style={field}
                />
              </View>
            </View>
          </>
        ) : null}

        {error ? (
          <Text size={14} tone="danger" style={{ marginTop: 14 }} accessibilityLiveRegion="assertive">
            {error}
          </Text>
        ) : null}
      </ScrollView>

      <View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: insets.bottom + 12, borderTopWidth: 1, borderTopColor: p.sep }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, paddingHorizontal: 4 }}>
          <Text size={14} tone="label2">
            {t.feeLine}
          </Text>
        </View>
        <Key label={t.submit(date ? dayPossessiveBn(date) : '')} onPress={submit} disabled={!valid} busy={busy} />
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
