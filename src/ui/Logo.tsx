import { View } from 'react-native';
import Svg, { Defs, G, Line, LinearGradient, Path, Stop } from 'react-native-svg';

import { BRAND_GRADIENT, usePalette } from '@/theme';
import { Text } from './Text';

const STAR = 'M24 6 L28.7 18.53 L42.07 19.13 L31.61 27.47 L35.17 40.37 L24 33 L12.83 40.37 L16.39 27.47 L5.93 19.13 L19.3 18.53 Z';

/** The star + plus mark. */
export function Mark({ size = 24 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Defs>
        <LinearGradient id="dk-g" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={BRAND_GRADIENT[0]} />
          <Stop offset="1" stopColor={BRAND_GRADIENT[1]} />
        </LinearGradient>
      </Defs>
      <Path d={STAR} fill="url(#dk-g)" stroke="url(#dk-g)" strokeWidth={5} strokeLinejoin="round" />
      <G stroke="#fff" strokeWidth={5} strokeLinecap="round">
        <Line x1="18.5" y1="25.5" x2="29.5" y2="25.5" />
        <Line x1="24" y1="20" x2="24" y2="31" />
      </G>
    </Svg>
  );
}

/** Full lockup: mark + "doctor কেমন". Used wherever the mark would otherwise stand alone. */
export function Lockup({ size = 24 }: { size?: number }) {
  const p = usePalette();
  const fs = Math.round(size * 0.82);
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel="doctor কেমন"
      style={{ flexDirection: 'row', alignItems: 'center', gap: Math.round(size * 0.3) }}
    >
      <Mark size={size} />
      <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
        <Text lang="en" display size={fs} style={{ letterSpacing: -0.3 }}>
          doctor
        </Text>
        <Text lang="bn" display size={Math.round(fs * 0.89)} color={p.dark ? p.tint : '#0277be'}>
          {' '}কেমন
        </Text>
      </View>
    </View>
  );
}
