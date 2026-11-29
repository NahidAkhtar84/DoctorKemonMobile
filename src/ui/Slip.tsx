import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { G, Line, Path } from 'react-native-svg';

import { usePalette } from '@/theme';
import { Text } from './Text';

const STAR = 'M24 6 L28.7 18.53 L42.07 19.13 L31.61 27.47 L35.17 40.37 L24 33 L12.83 40.37 L16.39 27.47 L5.93 19.13 L19.3 18.53 Z';
const Z = 7;

/**
 * The paper serial slip: warm paper, a blind-embossed seal in the corner, a
 * perforated tear line, and a zigzag torn bottom edge. `glow` lights its edge
 * sky blue when it is the patient's turn.
 */
export function Slip({ top, bottom, footer, glow }: { top: ReactNode; bottom: ReactNode; footer?: ReactNode; glow?: boolean }) {
  const p = usePalette();
  return (
    <View style={{ marginHorizontal: 16, marginTop: 6 }}>
      <View
        style={{
          borderTopLeftRadius: 12,
          borderTopRightRadius: 12,
          boxShadow: glow
            ? '0 0 0 1.5px #0ea5e9, 0 0 14px rgba(14,165,233,0.55), 0 10px 12px rgba(15,35,60,0.18)'
            : p.dark
              ? '0 1px 1px rgba(0,0,0,0.6), 0 10px 14px rgba(0,0,0,0.55)'
              : '0 1px 1px rgba(60,45,20,0.16), 0 10px 12px rgba(15,35,60,0.18)',
        }}
      >
        <LinearGradient colors={p.paper} style={[StyleSheet.absoluteFill, { borderTopLeftRadius: 12, borderTopRightRadius: 12 }]} />
        <View style={{ borderTopLeftRadius: 12, borderTopRightRadius: 12, overflow: 'hidden' }}>
          <Emboss />
          <View style={{ padding: 18, paddingBottom: 14 }}>{top}</View>
        </View>
        <Perforation />
        <View style={{ padding: 18, paddingTop: 14 }}>{bottom}</View>
        {footer}
      </View>
      {/* torn edge sits outside the shadowed body so its teeth read against the desk */}
      <ZigZag color={p.paper[1]} />
    </View>
  );
}

function Emboss() {
  const p = usePalette();
  const fill = p.dark ? '#0f3a57' : '#d9effc';
  return (
    <View pointerEvents="none" style={{ position: 'absolute', right: -14, top: -12, width: 104, height: 104, transform: [{ rotate: '-12deg' }] }}>
      <Svg width={104} height={104} viewBox="0 0 48 48">
        {/* highlight then shadow offsets make the seal read as pressed into the paper */}
        <Path d={STAR} fill={p.dark ? 'rgba(125,211,252,0.12)' : 'rgba(255,255,255,0.95)'} stroke="none" transform="translate(-0.5,-0.5)" />
        <Path d={STAR} fill={p.dark ? 'rgba(0,0,0,0.5)' : 'rgba(3,90,150,0.22)'} stroke="none" transform="translate(0.5,0.7)" />
        <Path d={STAR} fill={fill} stroke={fill} strokeWidth={5} strokeLinejoin="round" />
        <G stroke={p.dark ? '#103a57' : '#e4f4fd'} strokeWidth={5} strokeLinecap="round">
          <Line x1="18.5" y1="25.5" x2="29.5" y2="25.5" />
          <Line x1="24" y1="20" x2="24" y2="31" />
        </G>
      </Svg>
    </View>
  );
}

function Perforation() {
  const p = usePalette();
  const notch = { position: 'absolute' as const, top: -11, width: 22, height: 22, borderRadius: 11, backgroundColor: p.bg, boxShadow: p.shadow.well };
  return (
    <View style={{ height: 2, marginHorizontal: 14, flexDirection: 'row', justifyContent: 'space-between', overflow: 'visible' }}>
      {Array.from({ length: 40 }).map((_, i) => (
        <View key={i} style={{ width: 2.2, height: 2.2, borderRadius: 1.1, backgroundColor: p.dark ? 'rgba(233,238,245,0.18)' : 'rgba(15,35,60,0.28)' }} />
      ))}
      <View style={[notch, { left: -25 }]} />
      <View style={[notch, { right: -25 }]} />
    </View>
  );
}

function ZigZag({ color }: { color: string }) {
  // A row of downward teeth, drawn wide and clipped by the container width.
  const teeth = 60;
  const d = Array.from({ length: teeth })
    .map((_, i) => `L${i * 2 * Z + Z} ${Z} L${(i + 1) * 2 * Z} 0`)
    .join(' ');
  return (
    <View style={{ height: Z, overflow: 'hidden' }}>
      <Svg height={Z} width={teeth * 2 * Z}>
        <Path d={`M0 0 ${d} Z`} fill={color} />
      </Svg>
    </View>
  );
}

/** The numbering-machine ink stamp for a serial. */
export function InkSerial({ value, size = 54 }: { value: string; size?: number }) {
  const p = usePalette();
  return (
    <View
      style={{
        alignSelf: 'center',
        borderWidth: 2.5,
        borderColor: p.ink,
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingBottom: 2,
        marginTop: 8,
        transform: [{ rotate: '-2.5deg' }],
        opacity: 0.94,
      }}
    >
      <Text display="heavy" size={size} color={p.ink} style={{ letterSpacing: -0.5 }}>
        {value}
      </Text>
    </View>
  );
}
