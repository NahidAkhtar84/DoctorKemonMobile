import { useState } from 'react';
import { ActivityIndicator, Image, Linking, Pressable, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { ApiError, OfflineError } from '@/api/client';
import {
  appointmentRx,
  attachAppointmentRx,
  cancelAppointment,
  chamberSettings,
  CONSULTED,
  deleteAppointmentRx,
  followUpSuggest,
  type Appointment,
  type ChamberSettings,
  type FeeType,
} from '@/api/scheduling';
import { parseDay, clock, dayLabel, num, taka } from '@/i18n/format';
import { useDesk } from '@/i18n/desk';
import { isValidBDPhone, toInternationalBDPhone, toLocalDigits } from '@/lib/phone';
import { capturePrescription, choosePhotoSource, PermissionDenied } from '@/native/prescriptionPhoto';
import { useLang, usePalette } from '@/theme';
import { ask, CheckRow, Chip, Choice, Field, FormLabel, Icon, Key, SerialBadge, Sheet, Text } from '@/ui';

type Props = {
  appointment: Appointment | null;
  onClose: () => void;
  role: 'doctor' | 'assistant';
  settings?: ChamberSettings;
  /** Past the edit floor: everything shows, nothing changes. */
  readOnly?: boolean;
  /** Sends a PATCH (optimistic where the caller supports it); resolves with the saved appointment. */
  onPatch: (id: string, change: Partial<Appointment>) => Promise<Appointment | void>;
  onChanged?: () => void;
  onOpenHistory?: (a: Appointment) => void;
};

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const QUICK_DAYS = [7, 14, 30, 90, 180];
const latin = (s: string) => s.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)));

/**
 * Everything one can do to one appointment, as on the web's AppointmentRow +
 * AppointmentDetailSheet: status, fee, time, prescriptions, follow-up,
 * patient details and cancel. Shared by the doctor (English) and the
 * assistant (Bangla).
 */
export function AppointmentSheet(props: Props) {
  const t = useDesk();
  const a = props.appointment;
  return (
    <Sheet visible={!!a} onClose={props.onClose} title={a ? `${t.serial(num(a.serial_number, 'en'))} · ${a.patient_name}` : ''} closeLabel={t.close}>
      {a ? <Body key={a.id} {...props} appointment={a} /> : null}
    </Sheet>
  );
}

function Body({ appointment, onClose, role, settings: given, readOnly, onPatch, onChanged, onOpenHistory }: Props & { appointment: Appointment }) {
  const p = usePalette();
  const own = useQuery({ queryKey: ['chamber-settings', appointment.chamber_id], queryFn: () => chamberSettings(appointment.chamber_id), enabled: !given, staleTime: 60_000 });
  const settings = given ?? own.data;
  const t = useDesk();
  const lang = useLang();
  const qc = useQueryClient();
  // Local copy so every control reflects the saved state at once.
  const [a, setA] = useState(appointment);
  const [seen, setSeen] = useState(appointment);
  if (appointment !== seen) {
    setSeen(appointment);
    setA(appointment);
  }
  const [error, setError] = useState<string | null>(null);

  const cancelled = a.status === 'CANCELLED';
  const locked = readOnly || cancelled;
  const arrived = a.status !== 'SCHEDULED' && a.status !== 'NOT_ATTENDED' && !cancelled;
  const consulted = CONSULTED.includes(a.status);

  async function patch(change: Partial<Appointment>) {
    setError(null);
    const before = a;
    setA({ ...a, ...change });
    try {
      const saved = await onPatch(a.id, change);
      if (saved) setA(saved);
      onChanged?.();
      return true;
    } catch (e) {
      setA(before);
      setError(e instanceof OfflineError ? t.offline : e instanceof ApiError ? e.message : t.failed);
      return false;
    }
  }

  const gender = a.patient_gender === 'F' ? t.female : a.patient_gender === 'M' ? t.male : a.patient_gender === 'O' ? t.other : null;
  const who = [gender, a.patient_age != null ? `${num(a.patient_age, lang)}` : null, a.patient_phone ? `+880 ${toLocalDigits(a.patient_phone)}` : null].filter(Boolean).join(' · ');

  return (
    <View>
      {/* Identity */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 6 }}>
        <SerialBadge value={num(a.serial_number, lang)} state={consulted ? 'done' : arrived ? 'arrived' : 'booked'} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text size={18} weight="semibold" numberOfLines={2}>
            {a.patient_name}
          </Text>
          <Text size={13.5} tone="label2" numberOfLines={1}>
            {who}
          </Text>
        </View>
        {a.patient_phone ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Call" onPress={() => Linking.openURL(`tel:${a.patient_phone}`)} style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: p.surface, boxShadow: p.shadow.liftSm }}>
            <Icon name="phone" size={19} color={p.tint} />
          </Pressable>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
        {cancelled ? <Chip tone="danger" label={t.cancelled} /> : null}
        <Chip tone={a.is_returning ? 'tint' : 'plain'} label={a.is_returning ? t.returning : t.newPatient} />
        {a.booked_by_patient ? <Chip tone="plain" label={a.booked_from_id ? t.bookedOnlineExisting : t.bookedOnlineNew} /> : null}
        {a.has_negative_activity ? <Chip tone="danger" label={t.negative} /> : null}
      </View>
      {readOnly && !cancelled ? (
        <Text size={13} tone="label3" style={{ marginTop: 10 }}>
          {t.readOnly}
        </Text>
      ) : null}
      {error ? (
        <Text size={14} tone="danger" style={{ marginTop: 10 }} accessibilityLiveRegion="assertive">
          {error}
        </Text>
      ) : null}

      {role === 'doctor' && onOpenHistory ? (
        <Key variant="plain" label={t.history} trailing="history" onPress={() => onOpenHistory(a)} style={{ marginTop: 14 }} />
      ) : null}

      {/* Status */}
      <FormLabel>{t.status}</FormLabel>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Toggle label={t.arrived} on={arrived} disabled={locked || consulted} onPress={() => patch({ status: arrived ? 'SCHEDULED' : 'ATTENDED' })} />
        <Toggle label={t.consulted} on={consulted} disabled={locked || !arrived} onPress={() => patch({ status: consulted ? 'ATTENDED' : 'CONSULTED' })} />
        <Toggle label={a.fees_paid ? t.feesPaid : t.feeDue} on={a.fees_paid} tone="ok" disabled={locked || !arrived} onPress={() => patch({ fees_paid: !a.fees_paid })} />
      </View>
      {!arrived && !locked ? (
        <Text size={12.5} tone="label3" style={{ marginTop: 6 }}>
          {t.needsArrived}
        </Text>
      ) : null}

      {/* Time */}
      <TimeSection a={a} settings={settings} locked={locked} onSave={(hhmm) => patch({ appointment_time: hhmm, is_time_manually_set: true })} />

      {/* Fee */}
      <FeeSection a={a} settings={settings} locked={locked} onSave={(c) => patch(c)} />

      {/* Prescriptions */}
      {arrived ? <RxSection a={a} locked={!!readOnly} onChanged={() => { void qc.invalidateQueries({ queryKey: ['day'] }); onChanged?.(); }} /> : null}

      {/* Follow-up */}
      <FollowUpSection a={a} consulted={consulted} locked={locked} onSet={(d) => patch({ follow_up_date: d })} />

      {/* Patient details */}
      <DetailsSection a={a} role={role} locked={locked} onSave={(c) => patch(c)} />

      {!cancelled && !readOnly ? (
        <Key
          variant="plain"
          label={t.cancelAppt}
          trailing="trash"
          style={{ marginTop: 28 }}
          onPress={() =>
            ask(t.cancelConfirm, a.patient_name, [
              {
                label: t.cancelYes,
                style: 'destructive',
                onPress: async () => {
                  try {
                    await cancelAppointment(a.id);
                    onChanged?.();
                    onClose();
                  } catch (e) {
                    setError(e instanceof OfflineError ? t.offline : e instanceof Error ? e.message : t.failed);
                  }
                },
              },
              { label: t.cancel, style: 'cancel' },
            ])
          }
        />
      ) : null}
    </View>
  );
}

function Toggle({ label, on, onPress, disabled, tone = 'tint' }: { label: string; on: boolean; onPress: () => void; disabled?: boolean; tone?: 'tint' | 'ok' }) {
  const p = usePalette();
  const fill = tone === 'ok' ? p.okSoft : p.tintSoft;
  const ink = tone === 'ok' ? p.ok : p.onTintSoft;
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: on, disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 54,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 3,
        paddingHorizontal: 6,
        backgroundColor: on ? fill : p.surface,
        boxShadow: on || pressed ? `${p.shadow.well}${on ? `, inset 0 0 0 1.5px ${ink}` : ''}` : p.shadow.liftSm,
        opacity: disabled && !on ? 0.45 : 1,
      })}
    >
      <Icon name={on ? 'check' : 'plus'} size={16} color={on ? ink : p.label3} />
      <Text size={13.5} weight={on ? 'semibold' : 'medium'} color={on ? ink : p.label} align="center" numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

function TimeSection({ a, settings, locked, onSave }: { a: Appointment; settings?: ChamberSettings; locked: boolean; onSave: (hhmm: string) => Promise<boolean> }) {
  const t = useDesk();
  const lang = useLang();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(a.appointment_time?.slice(0, 5) ?? '');
  const wd = WEEKDAYS[parseDay(a.appointment_date).getDay()];
  const hours = settings?.visiting_hours.find((h) => h.day.toLowerCase().startsWith(wd.slice(0, 3)));
  const valid = /^([01]?\d|2[0-3]):[0-5]\d$/.test(value);
  return (
    <>
      <FormLabel
        right={
          !locked && !editing ? (
            <Text size={13.5} weight="semibold" tone="tint" onPress={() => setEditing(true)} accessibilityRole="button">
              {t.setTime}
            </Text>
          ) : undefined
        }
      >
        {t.time}
      </FormLabel>
      {editing ? (
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
          <Field
            value={value}
            onChange={(v) => setValue(latin(v).replace(/[^\d:]/g, '').slice(0, 5))}
            placeholder="HH:MM"
            keyboardType="numbers-and-punctuation"
            autoFocus
            style={{ flex: 1, marginTop: 0 }}
            hint={hours ? t.timeHint(clock(hours.visiting_hours_from, lang), clock(hours.visiting_hours_to, lang)) : undefined}
          />
          <Key
            compact
            label={t.save}
            disabled={!valid}
            onPress={async () => {
              const hh = value.padStart(5, '0');
              if (await onSave(hh)) setEditing(false);
            }}
            style={{ width: 96 }}
          />
        </View>
      ) : (
        <Text size={16}>{a.appointment_time ? clock(a.appointment_time, lang) : t.noTime}</Text>
      )}
    </>
  );
}

function FeeSection({ a, settings, locked, onSave }: { a: Appointment; settings?: ChamberSettings; locked: boolean; onSave: (c: Partial<Appointment>) => Promise<boolean> }) {
  const t = useDesk();
  const lang = useLang();
  const standard = (ft: FeeType | null) =>
    ft === 'new_patient' ? settings?.new_patient_fee : ft === 'old_patient' ? settings?.old_patient_fee : ft === 'other' ? settings?.other_fee_default : null;
  const [type, setType] = useState<FeeType | null>((a.fee_type as FeeType) ?? null);
  const [amount, setAmount] = useState(a.fee_amount ? String(Math.round(Number(a.fee_amount))) : '');
  const [charity, setCharity] = useState(!!a.is_charity);
  const [reason, setReason] = useState(a.charity_comment ?? '');
  const std = Number(standard(type) ?? 0);
  const below = !!amount && std > 0 && Number(amount) < std;
  const dirty =
    type !== (a.fee_type ?? null) ||
    amount !== (a.fee_amount ? String(Math.round(Number(a.fee_amount))) : '') ||
    charity !== !!a.is_charity ||
    reason !== (a.charity_comment ?? '');

  return (
    <>
      <FormLabel>{t.fee}</FormLabel>
      {locked ? (
        <Text size={16}>{a.fee_amount ? `${t.feeType[a.fee_type ?? ''] ?? ''} · ${taka(a.fee_amount, lang)}${a.is_charity ? ` · ${t.charityShort}` : ''}` : '—'}</Text>
      ) : (
        <>
          <Choice<FeeType>
            options={(['new_patient', 'old_patient', 'other'] as FeeType[]).map((v) => ({ value: v, label: standard(v) ? `${t.feeType[v]} · ${taka(standard(v)!, lang)}` : t.feeType[v] }))}
            value={type}
            onChange={(v) => {
              setType(v);
              const s = standard(v);
              if (s) setAmount(String(Math.round(Number(s))));
            }}
          />
          <Field label={t.amount} value={amount} onChange={(v) => setAmount(latin(v).replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" placeholder="0" />
          {below || charity ? (
            <View style={{ marginTop: 8 }}>
              <CheckRow label={t.charity} on={charity} onToggle={() => setCharity((c) => !c)} />
              {charity ? <Field value={reason} onChange={setReason} placeholder={t.charityReason} style={{ marginTop: 6 }} /> : null}
            </View>
          ) : null}
          {dirty ? (
            <Key
              variant="tonal"
              label={t.save}
              style={{ marginTop: 12 }}
              onPress={() => onSave({ fee_type: type, fee_amount: amount || null, is_charity: charity && (below || charity), charity_comment: charity ? reason : '' })}
            />
          ) : null}
        </>
      )}
    </>
  );
}

function RxSection({ a, locked, onChanged }: { a: Appointment; locked: boolean; onChanged: () => void }) {
  const p = usePalette();
  const t = useDesk();
  const lang = useLang();
  const q = useQuery({ queryKey: ['appt-rx', a.id], queryFn: () => appointmentRx(a.id) });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const list = q.data?.prescriptions ?? [];

  async function add() {
    const source = await choosePhotoSource({ title: t.addRx, camera: t.rxCamera, library: t.rxLibrary, cancel: t.cancel });
    if (!source) return;
    setBusy(true);
    setErr(null);
    try {
      const id = await capturePrescription(source);
      if (!id) return;
      await attachAppointmentRx(a.id, [id]);
      await q.refetch();
      onChanged();
    } catch (e) {
      setErr(e instanceof PermissionDenied ? t.rxPermission : e instanceof OfflineError ? t.offline : t.rxFailed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <FormLabel
        right={
          !locked && q.data?.upload_enabled !== false ? (
            <Text size={13.5} weight="semibold" tone="tint" onPress={busy ? undefined : add} accessibilityRole="button">
              {busy ? '…' : t.addRx}
            </Text>
          ) : undefined
        }
      >
        {t.rx}
      </FormLabel>
      {q.isLoading ? (
        <ActivityIndicator color={p.tint} style={{ alignSelf: 'flex-start' }} />
      ) : list.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {list.map((rx) => (
            <View key={rx.id}>
              <Pressable
                accessibilityRole="imagebutton"
                accessibilityLabel={rx.name}
                onPress={() => rx.url && Linking.openURL(rx.url)}
                style={{ width: 72, height: 90, borderRadius: 10, backgroundColor: p.surface2, boxShadow: p.shadow.liftSm, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}
              >
                {rx.url && rx.content_type?.startsWith('image/') ? <Image source={{ uri: rx.url }} style={{ width: 72, height: 90 }} resizeMode="cover" /> : <Icon name="file" color={p.label2} />}
              </Pressable>
              {rx.can_delete && !locked ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.rxDeleteYes}
                  hitSlop={8}
                  onPress={() =>
                    ask(t.rxDelete, undefined, [
                      {
                        label: t.rxDeleteYes,
                        style: 'destructive',
                        onPress: async () => {
                          try {
                            await deleteAppointmentRx(a.id, rx.id);
                            await q.refetch();
                            onChanged();
                          } catch {
                            setErr(t.failed);
                          }
                        },
                      },
                      { label: t.cancel, style: 'cancel' },
                    ])
                  }
                  style={{ position: 'absolute', top: -6, right: -6, width: 24, height: 24, borderRadius: 12, backgroundColor: p.surface, boxShadow: p.shadow.liftSm, alignItems: 'center', justifyContent: 'center' }}
                >
                  <Icon name="x" size={14} color={p.danger} />
                </Pressable>
              ) : null}
            </View>
          ))}
        </View>
      ) : (
        <Text size={15} tone="label2">
          {t.rxNone}
        </Text>
      )}
      {list.length ? (
        <Text size={12.5} tone="label3" style={{ marginTop: 6 }}>
          {t.rxCount(num(list.length, lang))}
        </Text>
      ) : null}
      {err ? (
        <Text size={13.5} tone="danger" style={{ marginTop: 6 }}>
          {err}
        </Text>
      ) : null}
    </>
  );
}

function FollowUpSection({ a, consulted, locked, onSet }: { a: Appointment; consulted: boolean; locked: boolean; onSet: (d: string | null) => Promise<boolean> }) {
  const p = usePalette();
  const t = useDesk();
  const lang = useLang();
  const [days, setDays] = useState<number | null>(null);
  const [custom, setCustom] = useState('');
  const n = days ?? (custom ? Number(custom) : null);
  const suggest = useQuery({
    queryKey: ['follow-up-suggest', a.chamber_id, n],
    queryFn: () => followUpSuggest(a.chamber_id, n!),
    enabled: !!n && n > 0,
  });

  return (
    <>
      <FormLabel>{t.followUp}</FormLabel>
      {a.follow_up_status === 'booked' ? (
        <Chip tone="ok" check label={a.follow_up_date ? `${t.followUpBooked} · ${dayLabel(a.follow_up_date, lang)}` : t.followUpBooked} />
      ) : !consulted ? (
        <Text size={14.5} tone="label2">
          {a.follow_up_date ? t.followUpOn(dayLabel(a.follow_up_date, lang)) : t.followUpNeedsConsulted}
        </Text>
      ) : (
        <>
          {a.follow_up_date ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <Icon name="repeat" size={16} color={p.tint} />
              <Text size={15} weight="semibold" tone="tint" style={{ flex: 1 }}>
                {t.followUpOn(dayLabel(a.follow_up_date, lang))}
              </Text>
              {!locked ? (
                <Text size={13.5} weight="semibold" tone="danger" onPress={() => onSet(null)} accessibilityRole="button">
                  {t.followUpClear}
                </Text>
              ) : null}
            </View>
          ) : null}
          {!locked ? (
            <>
              <Choice<number>
                options={QUICK_DAYS.map((d) => ({ value: d, label: t.days(num(d, lang)) }))}
                value={days}
                onChange={(v) => {
                  setDays(v);
                  setCustom('');
                }}
              />
              <Field
                label={t.customDays}
                value={custom}
                onChange={(v) => {
                  setCustom(latin(v).replace(/\D/g, '').slice(0, 3));
                  setDays(null);
                }}
                keyboardType="number-pad"
                placeholder="45"
              />
              {suggest.data ? (
                <Key
                  variant="tonal"
                  style={{ marginTop: 12 }}
                  label={`${t.followUpSet} · ${dayLabel(suggest.data.follow_up_date, lang)}`}
                  onPress={async () => {
                    if (await onSet(suggest.data!.follow_up_date)) {
                      setDays(null);
                      setCustom('');
                    }
                  }}
                />
              ) : suggest.isFetching ? (
                <ActivityIndicator color={p.tint} style={{ marginTop: 12 }} />
              ) : null}
            </>
          ) : null}
        </>
      )}
    </>
  );
}

function DetailsSection({ a, role, locked, onSave }: { a: Appointment; role: 'doctor' | 'assistant'; locked: boolean; onSave: (c: Partial<Appointment>) => Promise<boolean> }) {
  const t = useDesk();
  const [name, setName] = useState(a.patient_name);
  const [phone, setPhone] = useState(toLocalDigits(a.patient_phone ?? ''));
  const [contact, setContact] = useState(a.patient_contact_phone ? toLocalDigits(a.patient_contact_phone) : '');
  const [gender, setGender] = useState<'M' | 'F' | 'O' | null>(a.patient_gender || null);
  const [age, setAge] = useState(a.patient_age != null ? String(a.patient_age) : '');
  const [notes, setNotes] = useState(a.notes ?? '');
  const [note, setNote] = useState(a.assistant_note ?? '');
  const phoneOk = isValidBDPhone(phone);
  const contactOk = !contact || isValidBDPhone(contact);
  const dirty =
    name !== a.patient_name ||
    phone !== toLocalDigits(a.patient_phone ?? '') ||
    contact !== (a.patient_contact_phone ? toLocalDigits(a.patient_contact_phone) : '') ||
    gender !== (a.patient_gender || null) ||
    age !== (a.patient_age != null ? String(a.patient_age) : '') ||
    notes !== (a.notes ?? '') ||
    note !== (a.assistant_note ?? '');

  return (
    <>
      <FormLabel>{t.details}</FormLabel>
      <Field label={t.name} value={name} onChange={setName} editable={!locked} autoCapitalize="words" style={{ marginTop: 0 }} />
      <Field label={t.phone} value={phone} onChange={(v) => setPhone(latin(v).replace(/\D/g, '').slice(-11))} editable={!locked} keyboardType="phone-pad" error={phone && !phoneOk ? t.badPhone : null} />
      <Field label={t.contactPhone} value={contact} onChange={(v) => setContact(latin(v).replace(/\D/g, '').slice(-11))} editable={!locked} keyboardType="phone-pad" error={!contactOk ? t.badPhone : null} />
      <Text size={13} weight="semibold" tone="label2" style={{ marginTop: 14, marginBottom: 6, paddingHorizontal: 2 }}>
        {t.gender}
      </Text>
      <Choice<'M' | 'F' | 'O'>
        options={[
          { value: 'F', label: t.female },
          { value: 'M', label: t.male },
          { value: 'O', label: t.other },
        ]}
        value={gender}
        onChange={(v) => !locked && setGender(v)}
        clearable
      />
      <Field label={t.age} value={age} onChange={(v) => setAge(latin(v).replace(/\D/g, '').slice(0, 3))} editable={!locked} keyboardType="number-pad" />
      <Field label={t.notes} value={notes} onChange={setNotes} editable={!locked} multiline style={{ marginTop: 14 }} />
      <Field label={t.assistantNote} value={note} onChange={setNote} editable={!locked && role === 'assistant'} multiline />
      {dirty && !locked ? (
        <Key
          variant="tonal"
          label={t.saveDetails}
          disabled={!name.trim() || !phoneOk || !contactOk}
          style={{ marginTop: 14 }}
          onPress={() =>
            onSave({
              patient_name: name.trim(),
              patient_phone: toInternationalBDPhone(phone),
              patient_contact_phone: contact ? toInternationalBDPhone(contact) : '',
              patient_gender: gender ?? ('' as never),
              patient_age: age ? Number(age) : null,
              notes,
              assistant_note: note,
            })
          }
        />
      ) : null}
    </>
  );
}
