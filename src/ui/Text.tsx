import { Text as RNText, type TextProps, type TextStyle } from 'react-native';

import { fonts, useLang, usePalette, type Lang } from '@/theme';

type Weight = 'regular' | 'medium' | 'semibold' | 'bold';
type Tone = 'label' | 'label2' | 'label3' | 'tint' | 'ok' | 'warn' | 'danger' | 'onTint' | 'onTintSoft' | 'ink';

export type TProps = TextProps & {
  size?: number;
  weight?: Weight;
  tone?: Tone;
  /** Outfit (Latin) / Noto Bengali bold, for serials, counts and titles. */
  display?: boolean | 'heavy';
  /** Override the role language (e.g. the login screen before a role is known). */
  lang?: Lang;
  color?: string;
  align?: TextStyle['textAlign'];
};

/**
 * The one text primitive. Picks the font family from the role language and
 * weight, so screens never hard-code a family. Bangla runs get a taller line
 * height: conjuncts and matras clip at Latin leading.
 */
export function Text({ size = 16, weight = 'regular', tone = 'label', display, lang, color, align, style, ...rest }: TProps) {
  const p = usePalette();
  const roleLang = useLang();
  const l = lang ?? roleLang;
  const family = display
    ? l === 'bn'
      ? display === 'heavy'
        ? fonts.display.bnHeavy
        : fonts.display.bn
      : display === 'heavy'
        ? fonts.display.enHeavy
        : fonts.display.en
    : fonts[l][weight];
  const lineHeight = Math.round(size * (display ? 1.15 : l === 'bn' ? 1.5 : 1.35));
  return (
    <RNText
      {...rest}
      style={[{ fontFamily: family, fontSize: size, lineHeight, color: color ?? p[tone], textAlign: align }, style]}
    />
  );
}
