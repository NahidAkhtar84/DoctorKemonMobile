import { useState } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';

import { followUpSuggest, type Appointment } from '@/api/scheduling';
import { dayLabel } from '@/i18n/format';
import { doctor } from '@/i18n/strings';
import { usePalette } from '@/theme';
import { Card, Choice, Icon, Key, Text } from '@/ui';

const t = doctor.followUpSheet;

type Props = {
  appointment: Appointment | null;
  onClose: () => void;
  /** New follow-up date, or null to remove it. */
  onSet: (a: Appointment, date: string | null) => void;
};

/**
 * Doctor picks an interval; the chamber's next sitting on or after it is
 * the date. The patient's reminder SMS and the booking link hang off it.
 */
export function SetFollowUpSheet(props: Props) {
  return (
    <Modal
      visible={!!props.appointment}
      animationType="slide"
      presentationStyle={Platform.OS === 'ios' ? 'pageSheet' : 'fullScreen'}
      onRequestClose={props.onClose}
    >
      {props.appointment ? <Body {...props} appointment={props.appointment} /> : null}
    </Modal>
  );
}

function Body({ appointment: a, onClose, onSet }: Props & { appointment: Appointment }) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const [days, setDays] = useState<number | null>(null);
  const q = useQuery({
    queryKey: ['follow-up-suggest', a.chamber_id, days],
    queryFn: () => followUpSuggest(a.chamber_id, days!),
    enabled: days !== null,
    staleTime: 5 * 60_000,
  });
  const date = days !== null ? q.data?.follow_up_date : undefined;
  const ios = Platform.OS === 'ios';

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: ios ? 14 : insets.top + 8, paddingHorizontal: 12, paddingBottom: 8 }}>
        <Text size={17} weight="semibold" accessibilityRole="header" style={{ flex: 1, paddingLeft: 8 }}>
          {t.title}
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel={doctor.cancel} onPress={onClose} hitSlop={8} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="x" color={p.label} />
        </Pressable>
      </View>

      <View style={{ flex: 1, padding: 16, paddingTop: 4 }}>
        <Card style={{ marginHorizontal: 0, padding: 14 }}>
          <Text size={16} weight="semibold">
            #{a.serial_number} · {a.patient_name}
          </Text>
          {a.follow_up_date ? (
            <Text size={14} tone="label2">
              {t.current(dayLabel(a.follow_up_date, 'en'))}
            </Text>
          ) : null}
        </Card>

        <Text size={13.5} weight="semibold" tone="label2" style={{ marginTop: 18, marginBottom: 8, paddingHorizontal: 2 }}>
          {t.after}
        </Text>
        <Choice label={t.after} value={days} options={t.options.map((o) => ({ value: o.days, label: o.label }))} onChange={setDays} />

        {days !== null ? (
          <View style={{ marginTop: 18, paddingHorizontal: 2, minHeight: 52 }}>
            <Text size={13} tone="label2">
              {t.nextSitting}
            </Text>
            {q.isLoading ? (
              <ActivityIndicator style={{ alignSelf: 'flex-start', marginTop: 6 }} color={p.tint} />
            ) : q.error ? (
              <Text size={14} tone="danger">
                {q.error.message}
              </Text>
            ) : date ? (
              <Text display size={22}>
                {dayLabel(date, 'en')}
              </Text>
            ) : null}
          </View>
        ) : null}

        <Text size={13} tone="label3" style={{ marginTop: 12, paddingHorizontal: 2 }}>
          {t.smsNote}
        </Text>
      </View>

      <View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: insets.bottom + 12, gap: 10, borderTopWidth: 1, borderTopColor: p.sep }}>
        <Key label={date ? t.set(dayLabel(date, 'en')) : t.title} disabled={!date} onPress={() => (onSet(a, date!), onClose())} />
        {a.follow_up_date ? <Key variant="plain" label={t.remove} onPress={() => (onSet(a, null), onClose())} /> : null}
      </View>
    </View>
  );
}
