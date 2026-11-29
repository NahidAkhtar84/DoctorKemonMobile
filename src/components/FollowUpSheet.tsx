import { useState } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';

import { OfflineError } from '@/api/client';
import { bookFollowUp, followUpInfo, type BookedFollowUp } from '@/api/reviews';
import { bnDigits, dayLabel, dayPossessiveBn } from '@/i18n/format';
import { patient } from '@/i18n/strings';
import { usePalette } from '@/theme';
import { Card, Empty, Icon, Key, Text } from '@/ui';
import { DateChips } from './DateChips';

const t = patient.followUp;

type Props = {
  /** The visit whose follow-up is being booked; null hides the sheet. */
  appointmentId: string | null;
  onClose: () => void;
  onBooked: (a: BookedFollowUp, wasAlready: boolean) => void;
};

/**
 * The patient's own follow-up booking: the same token and date allowlist as
 * the reminder SMS link, so a second tap lands on the serial already taken.
 */
export function FollowUpSheet(props: Props) {
  return (
    <Modal
      visible={!!props.appointmentId}
      animationType="slide"
      presentationStyle={Platform.OS === 'ios' ? 'pageSheet' : 'fullScreen'}
      onRequestClose={props.onClose}
    >
      {props.appointmentId ? <Body {...props} appointmentId={props.appointmentId} /> : null}
    </Modal>
  );
}

function Body({ appointmentId, onClose, onBooked }: Props & { appointmentId: string }) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const q = useQuery({ queryKey: ['follow-up', appointmentId], queryFn: () => followUpInfo(appointmentId), staleTime: 0 });
  const info = q.data?.info;
  const [picked, setPicked] = useState<string | null>(null);
  const date = picked ?? info?.default_date ?? '';
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!q.data || !date) return;
    setBusy(true);
    setError(null);
    try {
      const r = await bookFollowUp(q.data.token, date);
      onBooked(r.booked_appointment, r.already_booked);
      onClose();
    } catch (e) {
      setBusy(false);
      setError(e instanceof OfflineError ? 'নেট নেই। নেট এলে আবার চেষ্টা করুন' : e instanceof Error ? e.message : String(e));
    }
  }

  const ios = Platform.OS === 'ios';
  const booked = info?.already_booked ? info.booked_appointment : null;

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: ios ? 14 : insets.top + 8, paddingHorizontal: 12, paddingBottom: 8 }}>
        <Text size={17} weight="semibold" accessibilityRole="header" style={{ flex: 1, paddingLeft: 8 }}>
          {t.title}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={patient.booking.close}
          onPress={onClose}
          hitSlop={8}
          style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
        >
          <Icon name="x" color={p.label} />
        </Pressable>
      </View>

      {q.isLoading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={p.tint} />
      ) : q.error || !info ? (
        <Empty>{q.error instanceof Error ? q.error.message : patient.visits.saveFailed}</Empty>
      ) : (
        <>
          <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 4 }}>
            <Card style={{ marginHorizontal: 0, padding: 14 }}>
              <Text size={16} weight="semibold">
                {info.doctor_name}
              </Text>
              <Text size={13.5} tone="label2">
                {[info.chamber_name, info.chamber_address].filter(Boolean).join(', ')}
              </Text>
              {info.suggested_date ? (
                <Text size={14} tone="tint" weight="semibold" style={{ marginTop: 8 }}>
                  {t.suggested(dayLabel(info.suggested_date, 'bn'))}
                </Text>
              ) : null}
              {info.follow_up_notes ? (
                <Text size={14} tone="label2" style={{ marginTop: 4 }}>
                  {info.follow_up_notes}
                </Text>
              ) : null}
            </Card>

            {booked ? (
              <Text size={15} weight="semibold" tone="ok" style={{ marginTop: 18, paddingHorizontal: 2 }}>
                {t.already(dayLabel(booked.appointment_date, 'bn'), bnDigits(booked.serial_number))}
              </Text>
            ) : info.available_dates.length ? (
              <>
                <Text size={13.5} weight="semibold" tone="label2" style={{ marginTop: 18, marginBottom: 8, paddingHorizontal: 2 }}>
                  {patient.booking.when}
                </Text>
                <DateChips dates={info.available_dates} value={date} onChange={setPicked} />
                {info.suggested_date_is_past ? (
                  <Text size={13} tone="warn" style={{ marginTop: 8, paddingHorizontal: 2 }}>
                    {t.past}
                  </Text>
                ) : null}
              </>
            ) : (
              <Text size={14.5} tone="label2" style={{ marginTop: 18, paddingHorizontal: 2 }}>
                {t.noDates}
              </Text>
            )}

            {error ? (
              <Text size={14} tone="danger" style={{ marginTop: 14 }} accessibilityLiveRegion="assertive">
                {error}
              </Text>
            ) : null}
          </ScrollView>

          <View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: insets.bottom + 12, borderTopWidth: 1, borderTopColor: p.sep }}>
            {booked ? (
              <Key label={t.open} onPress={() => (onBooked(booked, true), onClose())} />
            ) : (
              <>
                <Text size={13.5} tone="label2" align="center" style={{ marginBottom: 8 }}>
                  {patient.booking.feeLine}
                </Text>
                <Key label={patient.booking.submit(date ? dayPossessiveBn(date) : '')} onPress={submit} disabled={!date} busy={busy} />
              </>
            )}
          </View>
        </>
      )}
    </View>
  );
}
