import type { ComponentProps, ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fonts, useLang, usePalette } from '@/theme';
import { Icon } from './Icon';
import { Text } from './Text';

const hasBangla = (s: string) => /[ঀ-৿]/.test(s);

/** A labelled input set into a recessed well. */
export function Field({
  label,
  value,
  onChange,
  error,
  hint,
  style,
  ...input
}: {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  error?: string | null;
  hint?: string;
  style?: object;
} & Omit<ComponentProps<typeof TextInput>, 'value' | 'onChange' | 'onChangeText' | 'style'>) {
  const p = usePalette();
  const lang = useLang();
  const bn = hasBangla(value || String(input.placeholder ?? '')) || (lang === 'bn' && !value && !input.placeholder);
  return (
    <View style={[{ marginTop: 14 }, style]}>
      {label ? (
        <Text size={13} weight="semibold" tone="label2" style={{ marginBottom: 6, paddingHorizontal: 2 }}>
          {label}
        </Text>
      ) : null}
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholderTextColor={p.label3}
        accessibilityLabel={label}
        style={{
          minHeight: 50,
          borderRadius: 14,
          backgroundColor: p.surface,
          boxShadow: error ? `${p.shadow.well}, inset 0 0 0 1.5px ${p.danger}` : p.shadow.well,
          paddingHorizontal: 14,
          paddingVertical: input.multiline ? 12 : 0,
          textAlignVertical: input.multiline ? 'top' : 'center',
          fontFamily: bn ? fonts.bn.medium : fonts.en.medium,
          fontSize: 16,
          color: p.label,
        }}
        {...input}
      />
      {error ? (
        <Text size={12.5} tone="danger" style={{ marginTop: 5, paddingHorizontal: 2 }}>
          {error}
        </Text>
      ) : hint ? (
        <Text size={12.5} tone="label3" style={{ marginTop: 5, paddingHorizontal: 2 }}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

/** A section label inside a sheet or form. */
export function FormLabel({ children, right }: { children: string; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 22, marginBottom: 8, paddingHorizontal: 2 }}>
      <Text size={12.5} weight="semibold" tone="label2" style={{ letterSpacing: 0.4, textTransform: 'uppercase' }}>
        {children}
      </Text>
      {right}
    </View>
  );
}

/** A tickable row (checkbox). */
export function CheckRow({ label, on, onToggle, disabled }: { label: string; on: boolean; onToggle: () => void; disabled?: boolean }) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on, disabled }}
      onPress={onToggle}
      disabled={disabled}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, opacity: disabled ? 0.5 : 1 }}
    >
      <View
        style={{
          width: 24,
          height: 24,
          borderRadius: 7,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: on ? p.tint : p.surface,
          boxShadow: on ? p.shadow.liftSm : p.shadow.well,
        }}
      >
        {on ? <Icon name="check" size={16} color={p.onTint} /> : null}
      </View>
      <Text size={15} style={{ flex: 1 }}>
        {label}
      </Text>
    </Pressable>
  );
}

/**
 * A full-height sheet (iOS page sheet, Android full screen) with a title bar,
 * scrolling body and an optional pinned footer. Children mount only while open.
 */
export function Sheet({
  visible,
  onClose,
  title,
  closeLabel,
  children,
  footer,
  headerRight,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  closeLabel: string;
  children: ReactNode;
  footer?: ReactNode;
  headerRight?: ReactNode;
}) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const ios = Platform.OS === 'ios';
  return (
    <Modal visible={visible} animationType="slide" presentationStyle={ios ? 'pageSheet' : 'fullScreen'} onRequestClose={onClose}>
      {visible ? (
        <KeyboardAvoidingView style={{ flex: 1, backgroundColor: p.bg }} behavior={ios ? 'padding' : undefined}>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: ios ? 12 : insets.top + 6, paddingHorizontal: 8, paddingBottom: 6, gap: 4 }}>
            <Pressable accessibilityRole="button" accessibilityLabel={closeLabel} onPress={onClose} hitSlop={6} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="x" color={p.label} />
            </Pressable>
            <Text size={17} weight="semibold" accessibilityRole="header" numberOfLines={1} style={{ flex: 1 }}>
              {title}
            </Text>
            {headerRight}
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: footer ? 24 : insets.bottom + 32 }}>
            {children}
          </ScrollView>
          {footer ? (
            <View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: insets.bottom + 12, borderTopWidth: 1, borderTopColor: p.sep, backgroundColor: p.bg }}>{footer}</View>
          ) : null}
        </KeyboardAvoidingView>
      ) : null}
    </Modal>
  );
}
