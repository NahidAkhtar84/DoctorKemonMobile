import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';

import { usePalette } from '@/theme';
import { Groove } from './Surface';
import { Text } from './Text';

export type DialogOption = { label: string; style?: 'default' | 'cancel' | 'destructive'; onPress?: () => void };
type Dialog = { title: string; body?: string; options: DialogOption[] };

const useDialog = create<{ current: Dialog | null; set: (d: Dialog | null) => void }>((set) => ({
  current: null,
  set: (current) => set({ current }),
}));

/**
 * In-app replacement for Alert.alert: a bottom sheet of choices. Alert with
 * buttons degrades to window.confirm on web (two buttons at most, no lists),
 * so every choice or confirmation in the app goes through here instead.
 * With no options it is a plain notice with an OK button.
 */
export function ask(title: string, body?: string, options?: DialogOption[]) {
  useDialog.getState().set({ title, body, options: options?.length ? options : [{ label: 'OK', style: 'cancel' }] });
}

/** Mount once at the root. */
export function DialogHost() {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const d = useDialog((s) => s.current);
  const close = () => useDialog.getState().set(null);
  const cancel = d?.options.find((o) => o.style === 'cancel');
  const rest = d?.options.filter((o) => o !== cancel) ?? [];

  const run = (o: DialogOption) => {
    close();
    o.onPress?.();
  };

  return (
    <Modal visible={!!d} transparent animationType="fade" onRequestClose={() => (cancel ? run(cancel) : close())} statusBarTranslucent>
      <Pressable accessibilityLabel="Close" onPress={() => (cancel ? run(cancel) : close())} style={{ flex: 1, backgroundColor: p.scrim, justifyContent: 'flex-end' }}>
        <Pressable onPress={() => {}} style={{ paddingHorizontal: 12, paddingBottom: insets.bottom + 12, gap: 8 }}>
          {d ? (
            <>
              <View style={{ borderRadius: 20, backgroundColor: p.surface, boxShadow: p.shadow.float, overflow: 'hidden', maxHeight: 520 }}>
                <View style={{ paddingHorizontal: 18, paddingTop: 16, paddingBottom: d.body ? 12 : 10, gap: 4 }}>
                  <Text size={16} weight="semibold" accessibilityRole="header">
                    {d.title}
                  </Text>
                  {d.body ? (
                    <Text size={14} tone="label2">
                      {d.body}
                    </Text>
                  ) : null}
                </View>
                <ScrollView bounces={false}>
                  {rest.map((o, i) => (
                    <View key={`${o.label}-${i}`}>
                      <Groove inset={0} />
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => run(o)}
                        style={({ pressed }) => ({ minHeight: 52, justifyContent: 'center', paddingHorizontal: 18, backgroundColor: pressed ? p.surface2 : 'transparent' })}
                      >
                        <Text size={16} weight="medium" color={o.style === 'destructive' ? p.danger : p.tint}>
                          {o.label}
                        </Text>
                      </Pressable>
                    </View>
                  ))}
                </ScrollView>
              </View>
              {cancel ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => run(cancel)}
                  style={({ pressed }) => ({ minHeight: 54, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? p.surface2 : p.surface, boxShadow: p.shadow.lift })}
                >
                  <Text size={16} weight="semibold">
                    {cancel.label}
                  </Text>
                </Pressable>
              ) : null}
            </>
          ) : null}
        </Pressable>
      </Pressable>
    </Modal>
  );
}
