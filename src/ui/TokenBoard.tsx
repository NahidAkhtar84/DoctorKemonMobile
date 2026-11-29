import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, Pattern, Rect } from 'react-native-svg';

import { fonts, useLang, usePalette } from '@/theme';
import { Text } from './Text';

/**
 * The lit LED token board that shows who is being seen now. Dark glass in a
 * metal bezel, a dot-matrix screen over the digits, a glare across the top.
 * When the number changes the digits blink off and back on, like a real board
 * advancing (skipped under reduce-motion).
 */
export function TokenBoard({ value, caption, small, accessibilityLabel }: { value: string; caption: string; small?: boolean; accessibilityLabel: string }) {
  const p = usePalette();
  const lang = useLang();
  const w = small ? 72 : 100;
  const h = small ? 68 : 108;
  const r = small ? 11 : 14;
  const pitch = small ? 2 : 3;
  const gap = small ? 0.6 : 1;
  const grid = `rgba(2,7,13,${small ? 0.42 : 0.66})`;
  const [on] = useState(() => new Animated.Value(1));
  const prev = useRef(value);

  useEffect(() => {
    if (prev.current === value) return;
    prev.current = value;
    AccessibilityInfo.isReduceMotionEnabled().then((rm) => {
      if (rm) return;
      on.setValue(0);
      Animated.sequence([
        Animated.delay(280),
        Animated.timing(on, { toValue: 1, duration: 0, useNativeDriver: true }),
        Animated.timing(on, { toValue: 0.25, duration: 0, delay: 90, useNativeDriver: true }),
        Animated.timing(on, { toValue: 1, duration: 0, delay: 70, useNativeDriver: true }),
      ]).start();
    });
  }, [value, on]);

  const bezel = p.dark
    ? 'inset 0 0 0 1px #000, inset 0 4px 12px rgba(0,0,0,0.9), 0 0 0 3px #222d3d, 0 0 0 4px #3c4859, 0 0 0 5px #05080d, 0 10px 18px -4px rgba(0,0,0,0.7)'
    : 'inset 0 0 0 1px rgba(0,0,0,0.95), inset 0 4px 12px rgba(0,0,0,0.85), 0 0 0 3px #1b2533, 0 0 0 4px #4a5668, 0 0 0 5px #0b1119, 0 10px 18px -4px rgba(15,35,60,0.5)';

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      accessibilityLiveRegion="polite"
      style={{ width: w, height: h, borderRadius: r, boxShadow: bezel, margin: 5 }}
    >
      <LinearGradient colors={['#0f2a40', '#071321', '#03080f']} locations={[0, 0.55, 1]} style={[StyleSheet.absoluteFill, { borderRadius: r }]} />
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', gap: small ? 1 : 2 }]}>
        <Text
          size={small ? 9.5 : lang === 'bn' ? 11 : 10}
          color="#7dd3fc"
          style={{ fontFamily: lang === 'bn' ? fonts.bn.bold : 'Outfit_700Bold', opacity: 0.75, letterSpacing: lang === 'bn' ? 0.4 : 1.6, textTransform: 'uppercase' }}
        >
          {caption}
        </Text>
        <Animated.Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{
            opacity: on,
            fontFamily: lang === 'bn' ? fonts.display.bnHeavy : fonts.display.enHeavy,
            fontSize: small ? 40 : 60,
            lineHeight: small ? 44 : 64,
            color: '#e3f7ff',
            letterSpacing: -1,
            textShadowColor: 'rgba(56,189,248,0.9)',
            textShadowRadius: small ? 9 : 14,
            textShadowOffset: { width: 0, height: 0 },
            maxWidth: w - 8,
          }}
        >
          {value}
        </Animated.Text>
      </View>
      {/* dot-matrix screen */}
      <Svg style={[StyleSheet.absoluteFill]} width={w} height={h} pointerEvents="none">
        <Defs>
          <Pattern id={`led${pitch}`} width={pitch} height={pitch} patternUnits="userSpaceOnUse">
            {/* dark grid between the lit cells */}
            <Rect width={pitch} height={gap} fill={grid} />
            <Rect width={gap} height={pitch} fill={grid} />
          </Pattern>
        </Defs>
        <Rect width={w} height={h} rx={r} fill={`url(#led${pitch})`} />
      </Svg>
      {/* glare */}
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(255,255,255,0.16)', 'rgba(255,255,255,0.05)', 'transparent']}
        locations={[0, 0.34, 0.35]}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.6, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius: r }]}
      />
    </View>
  );
}
