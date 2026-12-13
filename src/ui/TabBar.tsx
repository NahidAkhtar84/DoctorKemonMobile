import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from 'expo-router/js-tabs';

import { usePalette } from '@/theme';
import { Icon } from './Icon';
import type { IconName } from './icons';
import { Text } from './Text';

export type TabMeta = Record<string, { label: string; icon: IconName }>;

/**
 * The role's tab rail: a light-metal strip along the bottom. The current tab
 * sits pushed into a tinted well; the others stay flush. Routes missing from
 * `tabs` (detail screens declared with `href: null`) never get a button.
 */
export function TabBar({ state, navigateToTab, tabs }: BottomTabBarProps & { tabs: TabMeta }) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ boxShadow: p.shadow.float }}>
      <LinearGradient colors={p.raised2} style={StyleSheet.absoluteFill} />
      <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: p.sep }} />
      <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: p.groove }} />
      <View style={{ flexDirection: 'row', paddingHorizontal: 8, paddingTop: 6, paddingBottom: Math.max(insets.bottom, 8) }}>
        {state.routes.map((route, i) => {
          const meta = tabs[route.name];
          if (!meta) return null;
          const on = state.index === i;
          const press = () => {
            if (on) return;
            if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
            navigateToTab(route.key);
          };
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              accessibilityLabel={meta.label}
              onPress={press}
              style={{ flex: 1, alignItems: 'center', minHeight: 50, justifyContent: 'center' }}
            >
              <View
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 4,
                  borderRadius: 999,
                  backgroundColor: on ? p.tintSoft : 'transparent',
                  boxShadow: on ? p.shadow.well : undefined,
                }}
              >
                <Icon name={meta.icon} size={21} color={on ? p.onTintSoft : p.label3} strokeWidth={on ? 2.2 : 1.9} />
              </View>
              <Text size={11.5} weight={on ? 'semibold' : 'medium'} color={on ? p.onTintSoft : p.label2} style={{ marginTop: 3 }} numberOfLines={1}>
                {meta.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
