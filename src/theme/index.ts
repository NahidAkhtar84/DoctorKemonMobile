import { useColorScheme } from 'react-native';

import { useSession } from '@/state/session';
import { dark, light, type Palette } from './tokens';

export { radius, BRAND_GRADIENT } from './tokens';
export type { Palette } from './tokens';

export function usePalette(): Palette {
  return useColorScheme() === 'dark' ? dark : light;
}

export type Lang = 'en' | 'bn';

/**
 * Language follows role: the doctor sees English, the assistant and the
 * patient see practical Bangla. Signed-out screens are Bangla (most people
 * opening the app are patients).
 */
export function useLang(): Lang {
  const role = useSession((s) => s.user?.kind);
  return role === 'doctor' ? 'en' : 'bn';
}

/**
 * Font families, one per weight (RN picks a face by family name, not by
 * fontWeight, for custom fonts). Bangla screens set every run in Noto Sans
 * Bengali: it carries Latin too, and Android does not fall back per glyph
 * from a custom family.
 */
export const fonts = {
  en: {
    regular: 'Geist_400Regular',
    medium: 'Geist_500Medium',
    semibold: 'Geist_600SemiBold',
    bold: 'Geist_700Bold',
  },
  bn: {
    regular: 'NotoSansBengali_400Regular',
    medium: 'NotoSansBengali_500Medium',
    semibold: 'NotoSansBengali_600SemiBold',
    bold: 'NotoSansBengali_700Bold',
  },
  display: {
    en: 'Outfit_700Bold',
    enHeavy: 'Outfit_800ExtraBold',
    bn: 'NotoSansBengali_700Bold',
    bnHeavy: 'NotoSansBengali_800ExtraBold',
  },
} as const;
