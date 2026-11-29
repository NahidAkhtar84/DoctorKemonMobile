import type { ReactNode } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePalette } from '@/theme';
import { Icon } from './Icon';
import type { IconName } from './icons';
import { Lockup } from './Logo';
import { Text } from './Text';

/**
 * Top of a role's home screen. The full lockup leads (never a lone mark),
 * the large title sits under it, and the chamber/date line under that.
 */
export function HomeHeader({ title, sub, actions }: { title?: string; sub?: ReactNode; actions?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
        <Lockup size={Platform.OS === 'ios' ? 24 : 26} />
        <View style={{ flexDirection: 'row', gap: 4 }}>{actions}</View>
      </View>
      {title ? (
        <Text display size={30} style={{ marginTop: 10 }} accessibilityRole="header">
          {title}
        </Text>
      ) : null}
      {sub ? <View style={{ marginTop: 2 }}>{sub}</View> : null}
    </View>
  );
}

/** Pushed-screen header: back key + title. */
export function BackHeader({ title, onBack, backLabel, actions }: { title: string; onBack: () => void; backLabel: string; actions?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: insets.top + 4, paddingHorizontal: 8, paddingBottom: 4, flexDirection: 'row', alignItems: 'center', minHeight: 52 }}>
      <HeaderIcon name={Platform.OS === 'ios' ? 'cl' : 'back'} label={backLabel} onPress={onBack} />
      <Text size={17} weight="semibold" style={{ flex: 1, marginLeft: 4 }} numberOfLines={1} accessibilityRole="header">
        {title}
      </Text>
      {actions}
    </View>
  );
}

export function HeaderIcon({ name, label, onPress }: { name: IconName; label: string; onPress: () => void }) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', boxShadow: pressed ? p.shadow.well : undefined })}
    >
      <Icon name={name} color={p.tint} />
    </Pressable>
  );
}

/** Section heading over a list: "Waiting · 4" with an optional right-side note/link. */
export function SectionHead({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 22, paddingBottom: 8 }}>
      <Text size={13.5} weight="semibold" tone="label2">
        {title}
      </Text>
      {typeof right === 'string' ? (
        <Text size={13} tone="label3">
          {right}
        </Text>
      ) : (
        right
      )}
    </View>
  );
}
