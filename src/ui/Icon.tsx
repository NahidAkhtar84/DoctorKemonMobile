import { SvgXml } from 'react-native-svg';

import { usePalette } from '@/theme';
import { ICONS, type IconName } from './icons';

export function Icon({ name, size = 22, color, strokeWidth = 2 }: { name: IconName; size?: number; color?: string; strokeWidth?: number }) {
  const p = usePalette();
  const c = color ?? p.label;
  const xml = `<svg viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;
  return <SvgXml xml={xml} width={size} height={size} />;
}
