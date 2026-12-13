import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';

import { ApiError, OfflineError } from '@/api/client';
import { addAssistant, chamberAssistants, remarks, removeAssistant } from '@/api/doctor';
import { dx } from '@/i18n/doctorApp';
import { dayLabel } from '@/i18n/format';
import { isValidBDPhone, toInternationalBDPhone, toLocalDigits } from '@/lib/phone';
import { usePalette } from '@/theme';
import { ask, Card, Chip, Empty, Field, Groove, Key, Row, Sheet, Text } from '@/ui';

/** Who helps at this chamber's desk: add by phone, remove with a confirm. */
export function AssistantsSheet({ chamberId, chamberName, visible, onClose }: { chamberId: string | null; chamberName?: string; visible: boolean; onClose: () => void }) {
  const p = usePalette();
  const t = dx.assistants;
  const q = useQuery({ queryKey: ['assistants', chamberId], queryFn: () => chamberAssistants(chamberId!), enabled: visible && !!chamberId });
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ok = isValidBDPhone(phone);

  async function add() {
    setBusy(true);
    setError(null);
    try {
      await addAssistant(chamberId!, toInternationalBDPhone(phone));
      setPhone('');
      await q.refetch();
    } catch (e) {
      setError(e instanceof OfflineError ? 'No internet connection' : e instanceof ApiError ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet visible={visible} onClose={onClose} title={t.title} closeLabel="Close">
      <Text size={15} tone="label2" style={{ marginTop: 4 }}>
        {[chamberName, t.lead].filter(Boolean).join(' · ')}
      </Text>
      <Card style={{ marginHorizontal: 0, marginTop: 16 }}>
        {q.isLoading ? (
          <ActivityIndicator color={p.tint} style={{ padding: 20 }} />
        ) : q.data?.length ? (
          q.data.map((a, i) => (
            <View key={a.id}>
              {i ? <Groove /> : null}
              <Row
                title={a.assistant_name || `+880 ${toLocalDigits(a.assistant_phone)}`}
                meta={`+880 ${toLocalDigits(a.assistant_phone)}`}
                trailing={
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    {!a.is_active ? <Chip label={t.inactive} /> : null}
                    <Text
                      size={14}
                      weight="semibold"
                      tone="danger"
                      accessibilityRole="button"
                      onPress={() =>
                        ask(t.removeQ(a.assistant_name || a.assistant_phone), t.removeBody, [
                          {
                            label: t.remove,
                            style: 'destructive',
                            onPress: async () => {
                              try {
                                await removeAssistant(chamberId!, a.assistant_id);
                                await q.refetch();
                              } catch (e) {
                                ask(e instanceof Error ? e.message : String(e));
                              }
                            },
                          },
                          { label: 'Cancel', style: 'cancel' },
                        ])
                      }
                    >
                      {t.remove}
                    </Text>
                  </View>
                }
              />
            </View>
          ))
        ) : (
          <Empty>{t.none}</Empty>
        )}
      </Card>
      <Field
        label={t.add}
        value={phone}
        onChange={(v) => setPhone(v.replace(/\D/g, '').slice(-11))}
        placeholder="01XXXXXXXXX"
        keyboardType="phone-pad"
        error={phone.length >= 11 && !ok ? t.badPhone : error}
        style={{ marginTop: 20 }}
      />
      <Key label={t.addCta} trailing="plus" disabled={!ok} busy={busy} onPress={add} style={{ marginTop: 12 }} />
    </Sheet>
  );
}

/** The day's flagged desk changes (cancellations, edits after the fact), read-only. */
export function RemarksSheet({ chamberId, date, visible, onClose }: { chamberId: string | null; date: string | null; visible: boolean; onClose: () => void }) {
  const p = usePalette();
  const t = dx.remarks;
  const q = useQuery({ queryKey: ['remarks', chamberId, date], queryFn: () => remarks(chamberId!, date!), enabled: visible && !!chamberId && !!date });
  return (
    <Sheet visible={visible} onClose={onClose} title={t.title} closeLabel="Close">
      <Text size={15} tone="label2" style={{ marginTop: 4 }}>
        {[date ? dayLabel(date, 'en') : null, t.lead].filter(Boolean).join(' · ')}
      </Text>
      {q.isLoading ? (
        <ActivityIndicator color={p.tint} style={{ marginTop: 24 }} />
      ) : q.data?.length ? (
        q.data.map((r) => (
          <Card key={r.appointment_id} style={{ marginHorizontal: 0, marginTop: 14 }}>
            <View style={{ padding: 14, gap: 8 }}>
              <Text size={16} weight="semibold">
                {`#${r.serial_number} · ${r.patient_name}`}
              </Text>
              {r.events.map((e, i) => (
                <View key={i}>
                  <Text size={14.5}>{e.summary}</Text>
                  <Text size={12.5} tone="label3">
                    {[e.actor_name, e.actor_role, new Date(e.created_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })].filter(Boolean).join(' · ')}
                  </Text>
                </View>
              ))}
            </View>
          </Card>
        ))
      ) : (
        <Card style={{ marginHorizontal: 0, marginTop: 14 }}>
          <Empty>{t.none}</Empty>
        </Card>
      )}
    </Sheet>
  );
}
