import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { radius, usePalette } from '@/theme';

/**
 * A raised card: soft top-lit gradient, a highlight on its top edge and a
 * lift shadow, like a panel set on the desk.
 */
export function Card({ children, style, flat }: { children: ReactNode; style?: StyleProp<ViewStyle>; flat?: boolean }) {
  const p = usePalette();
  return (
    <View style={[{ marginHorizontal: 16, borderRadius: radius.card, boxShadow: flat ? p.shadow.rest : p.shadow.lift }, style]}>
      <LinearGradient
        colors={p.raised}
        style={[StyleSheet.absoluteFill, { borderRadius: radius.card, boxShadow: p.hl }]}
      />
      <View style={{ borderRadius: radius.card, overflow: 'hidden' }}>{children}</View>
    </View>
  );
}

/** Engraved divider between rows: a dark hairline over a light one. */
export function Groove({ inset = 62 }: { inset?: number }) {
  const p = usePalette();
  return (
    <View style={{ marginLeft: inset }}>
      <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: p.sep }} />
      <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: p.groove }} />
    </View>
  );
}

/** The page desk behind everything. */
export function Desk({ children }: { children: ReactNode }) {
  const p = usePalette();
  return (
    <LinearGradient colors={p.desk} style={{ flex: 1 }}>
      {children}
    </LinearGradient>
  );
}
