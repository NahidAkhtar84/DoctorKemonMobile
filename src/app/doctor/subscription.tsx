import { useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { ApiError, OfflineError } from '@/api/client';
import { mySubscription, packages, paymentInfo, requestPurchase, type Package } from '@/api/doctor';
import { Screen } from '@/components/Screen';
import { dx } from '@/i18n/doctorApp';
import { dayLabel, taka } from '@/i18n/format';
import { isValidBDPhone, toInternationalBDPhone } from '@/lib/phone';
import { usePalette } from '@/theme';
import { Card, Chip, Choice, Field, FormLabel, Icon, Key, SectionHead, Text } from '@/ui';

const t = dx.plan;

/**
 * Plan status and renewal. Android and web show the bKash/Nagad payment
 * steps as the website does; iOS must not take payment outside the App
 * Store, so there the app shows status and a call-back offer only.
 */
export default function DoctorSubscription() {
  const p = usePalette();
  const qc = useQueryClient();
  const ios = Platform.OS === 'ios';
  const sub = useQuery({ queryKey: ['subscription'], queryFn: mySubscription });
  const pk = useQuery({ queryKey: ['packages'], queryFn: packages, enabled: !ios });
  const pay = useQuery({ queryKey: ['payment-info'], queryFn: paymentInfo });
  const [picked, setPicked] = useState<Package | null>(null);
  const [provider, setProvider] = useState<string | null>(null);
  const [sender, setSender] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const s = sub.data;

  async function submit() {
    if (!picked || !provider) return;
    setBusy(true);
    setError(null);
    try {
      await requestPurchase({ package: picked.id, provider, sender_phone: toInternationalBDPhone(sender) });
      setDone(true);
      void qc.invalidateQueries({ queryKey: ['subscription'] });
    } catch (e) {
      setError(e instanceof OfflineError ? 'No internet connection' : e instanceof ApiError ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  const support = pay.data?.support_numbers?.[0];

  return (
    <Screen title={t.title} onRefresh={() => void sub.refetch()} refreshing={sub.isRefetching}>
      {!s ? (
        <ActivityIndicator color={p.tint} style={{ marginTop: 30 }} />
      ) : (
        <Card style={{ marginTop: 4 }}>
          <View style={{ padding: 16, gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text display size={20} style={{ flex: 1 }}>
                {s.package?.name ?? s.last_package?.name ?? '—'}
              </Text>
              <Chip tone={s.is_active ? 'ok' : 'warn'} check={s.is_active} label={s.in_grace_period ? t.grace : s.is_active ? t.active : t.ended} />
            </View>
            {s.covered_until ? (
              <Text size={14.5} tone="label2">
                {[t.until(dayLabel(s.covered_until.slice(0, 10), 'en')), s.is_active ? t.daysLeft(s.days_remaining) : null, s.queued_count ? t.queued(s.queued_count) : null].filter(Boolean).join(' · ')}
              </Text>
            ) : null}
            {s.pending_request ? (
              <Text size={14} tone="tint" style={{ marginTop: 4 }}>
                {t.pending}
              </Text>
            ) : null}
          </View>
        </Card>
      )}

      {ios ? (
        <Card style={{ marginTop: 16 }}>
          <View style={{ padding: 16, gap: 12 }}>
            <Text size={15}>{t.iosCall}</Text>
            {support ? <Key variant="tonal" label={`${t.callUs} · ${support}`} trailing="phone" onPress={() => Linking.openURL(`tel:${support}`)} /> : null}
          </View>
        </Card>
      ) : done ? (
        <Card style={{ marginTop: 16 }}>
          <View style={{ padding: 16, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <Icon name="check" color={p.ok} />
            <Text size={15} style={{ flex: 1 }}>
              {t.sent}
            </Text>
          </View>
        </Card>
      ) : s?.can_purchase !== false && !s?.pending_request ? (
        <>
          <SectionHead title={t.choose} />
          {(pk.data ?? []).map((x) => {
            const on = picked?.id === x.id;
            return (
              <Pressable key={x.id} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setPicked(x)}>
                <Card style={{ marginBottom: 10, boxShadow: on ? `${p.shadow.well}, inset 0 0 0 2px ${p.tint}` : undefined }}>
                  <View style={{ padding: 14, gap: 4 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Text size={17} weight="semibold" style={{ flex: 1 }}>
                        {x.name}
                      </Text>
                      {x.is_popular ? <Chip tone="tint" label={t.popular} /> : null}
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                      <Text display size={22}>
                        {taka(x.effective_price, 'en')}
                      </Text>
                      {x.has_offer ? (
                        <Text size={14} tone="label3" style={{ textDecorationLine: 'line-through' }}>
                          {taka(x.price, 'en')}
                        </Text>
                      ) : null}
                      <Text size={13.5} tone="label2">{`/ ${t.perDays(x.duration_days)}`}</Text>
                    </View>
                    {x.tagline ? (
                      <Text size={13.5} tone="label2">
                        {x.tagline}
                      </Text>
                    ) : null}
                    {on
                      ? x.features.map((f) => (
                          <Text key={f.id} size={13.5}>
                            {`✓ ${f.text}`}
                          </Text>
                        ))
                      : null}
                  </View>
                </Card>
              </Pressable>
            );
          })}

          {picked && pay.data ? (
            <View style={{ paddingHorizontal: 16 }}>
              <FormLabel>{t.pay}</FormLabel>
              <Text size={15}>{t.payTo(pay.data.payment_number)}</Text>
              <Text size={13} weight="semibold" tone="label2" style={{ marginTop: 14, marginBottom: 6 }}>
                {t.provider}
              </Text>
              <Choice<string> options={pay.data.providers.map((x) => ({ value: x.value, label: x.label }))} value={provider} onChange={setProvider} />
              <Field label={t.sender} value={sender} onChange={(v) => setSender(v.replace(/\D/g, '').slice(-11))} keyboardType="phone-pad" placeholder="01XXXXXXXXX" />
              {error ? (
                <Text size={14} tone="danger" style={{ marginTop: 10 }}>
                  {error}
                </Text>
              ) : null}
              <Key label={t.submit} busy={busy} disabled={!provider || !isValidBDPhone(sender)} onPress={submit} style={{ marginTop: 16 }} />
            </View>
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}
