import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { ApiError, OfflineError } from '@/api/client';
import { chamberSettings, saveChamberSettings, type ChamberSettings } from '@/api/scheduling';
import { useDesk } from '@/i18n/desk';
import { num } from '@/i18n/format';
import { useLang, usePalette } from '@/theme';
import { Choice, Field, FormLabel, Key, Sheet, Text } from '@/ui';

const INTERVALS = [5, 10, 15, 20, 30];
const latin = (s: string) => s.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)));
const whole = (v: string | null | undefined) => (v ? String(Math.round(Number(v))) : '');

/**
 * Per-chamber desk settings. Slot length and start time are for anyone at
 * the desk; online booking and fees belong to the doctor (the assistant sees
 * them read-only, as the API refuses those fields from an assistant).
 */
export function ChamberSettingsSheet({ chamberId, visible, onClose, role }: { chamberId: string | null; visible: boolean; onClose: () => void; role: 'doctor' | 'assistant' }) {
  const t = useDesk();
  return (
    <Sheet visible={visible && !!chamberId} onClose={onClose} title={t.settings} closeLabel={t.close}>
      {chamberId && visible ? <Body chamberId={chamberId} onClose={onClose} owner={role === 'doctor'} /> : null}
    </Sheet>
  );
}

function Body({ chamberId, onClose, owner }: { chamberId: string; onClose: () => void; owner: boolean }) {
  const p = usePalette();
  const q = useQuery({ queryKey: ['chamber-settings', chamberId], queryFn: () => chamberSettings(chamberId) });
  if (!q.data) return <ActivityIndicator color={p.tint} style={{ marginTop: 40 }} />;
  return <Form s={q.data} chamberId={chamberId} onClose={onClose} owner={owner} />;
}

function Form({ s, chamberId, onClose, owner }: { s: ChamberSettings; chamberId: string; onClose: () => void; owner: boolean }) {
  const t = useDesk();
  const lang = useLang();
  const qc = useQueryClient();
  const [interval, setInterval] = useState(s.slot_interval_minutes);
  const [start, setStart] = useState(s.default_session_start_time?.slice(0, 5) ?? '');
  const [open, setOpen] = useState(s.open_to_take_appointment);
  const [newFee, setNewFee] = useState(whole(s.new_patient_fee));
  const [oldFee, setOldFee] = useState(whole(s.old_patient_fee));
  const [otherFee, setOtherFee] = useState(whole(s.other_fee_default));
  const [days, setDays] = useState(String(s.returning_threshold_days ?? ''));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startOk = !start || /^([01]?\d|2[0-3]):[0-5]\d$/.test(start);

  async function save() {
    const patch: Partial<ChamberSettings> = {
      slot_interval_minutes: interval,
      default_session_start_time: start ? `${start.padStart(5, '0')}:00` : null,
    };
    if (owner) {
      Object.assign(patch, {
        open_to_take_appointment: open,
        new_patient_fee: newFee || null,
        old_patient_fee: oldFee || null,
        other_fee_default: otherFee || null,
        returning_threshold_days: days ? Number(days) : s.returning_threshold_days,
      });
    }
    setBusy(true);
    try {
      const saved = await saveChamberSettings(chamberId, patch);
      qc.setQueryData(['chamber-settings', chamberId], saved);
      void qc.invalidateQueries({ queryKey: ['day'] });
      onClose();
    } catch (e) {
      setError(e instanceof OfflineError ? t.offline : e instanceof ApiError ? e.message : t.failed);
    } finally {
      setBusy(false);
    }
  }

  const digits = (set: (v: string) => void, max = 6) => (v: string) => set(latin(v).replace(/\D/g, '').slice(0, max));

  return (
    <View>
      <Text size={15} tone="label2" style={{ marginTop: 4 }}>
        {s.chamber_name}
      </Text>
      <FormLabel>{t.interval}</FormLabel>
      <Choice<number> options={INTERVALS.map((m) => ({ value: m, label: num(m, lang) }))} value={interval} onChange={(v) => v && setInterval(v)} />
      <Field
        label={t.startTime}
        value={start}
        onChange={(v) => setStart(latin(v).replace(/[^\d:]/g, '').slice(0, 5))}
        placeholder="17:00"
        keyboardType="numbers-and-punctuation"
        error={startOk ? null : 'HH:MM'}
      />

      <FormLabel right={!owner ? <Text size={12.5} tone="label3">{t.ownerOnly}</Text> : undefined}>{t.onlineBooking}</FormLabel>
      <View pointerEvents={owner ? 'auto' : 'none'} style={{ opacity: owner ? 1 : 0.6 }}>
        <Choice<boolean>
          options={[
            { value: true, label: t.on },
            { value: false, label: t.off },
          ]}
          value={open}
          onChange={(v) => v !== null && setOpen(v)}
        />
      </View>
      <Field label={t.newFee} value={newFee} onChange={digits(setNewFee)} keyboardType="number-pad" editable={owner} />
      <Field label={t.oldFee} value={oldFee} onChange={digits(setOldFee)} keyboardType="number-pad" editable={owner} />
      <Field label={t.otherFee} value={otherFee} onChange={digits(setOtherFee)} keyboardType="number-pad" editable={owner} />
      <Field label={t.returningDays} value={days} onChange={digits(setDays, 4)} keyboardType="number-pad" editable={owner} />

      {error ? (
        <Text size={14} tone="danger" style={{ marginTop: 12 }} accessibilityLiveRegion="assertive">
          {error}
        </Text>
      ) : null}
      <Key label={busy ? t.saving : t.save} busy={busy} disabled={!startOk} onPress={save} style={{ marginTop: 20 }} />
    </View>
  );
}
