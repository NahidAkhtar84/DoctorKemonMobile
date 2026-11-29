/**
 * Design tokens ported from design/prototype-skeuomorphic.html.
 *
 * The material world is "the chamber made of real things": raised surfaces
 * with a top highlight, recessed wells, enamel chips, a lit LED token board,
 * a paper serial slip. Gradients are [top, bottom] pairs for expo-linear-gradient;
 * shadows are CSS box-shadow strings (RN New Architecture supports lists and
 * `inset`).
 */

export type Grad = readonly [string, string];

export type Palette = {
  dark: boolean;
  bg: string;
  desk: Grad;
  surface: string;
  surface2: string;
  surface3: string;
  raised: Grad;
  raised2: Grad;
  paper: Grad;
  label: string;
  label2: string;
  label3: string;
  sep: string;
  tint: string;
  tintBright: string;
  tintSoft: string;
  onTint: string;
  onTintSoft: string;
  ok: string;
  okFill: string;
  okSoft: string;
  warn: string;
  warnSoft: string;
  danger: string;
  dangerSoft: string;
  ink: string;
  keyStops: readonly [string, string, string];
  enamel: { sky: Grad; ok: Grad; warn: Grad; danger: Grad };
  shadow: {
    rest: string;
    lift: string;
    liftSm: string;
    well: string;
    keyEdge: string;
    keyLift: string;
    float: string;
  };
  hl: string;
  groove: string;
  scrim: string;
};

export const light: Palette = {
  dark: false,
  bg: '#f3f7fa',
  desk: ['#eef2f6', '#e4eaf0'],
  surface: '#ffffff',
  surface2: '#eaf1f6',
  surface3: '#dfe9f1',
  raised: ['#ffffff', '#f4f7fa'],
  raised2: ['#f7f9fb', '#e9eff4'],
  paper: ['#fffdf8', '#fbf8f0'],
  label: '#111827',
  label2: '#5b6575',
  label3: '#738094',
  sep: 'rgba(17,24,39,0.09)',
  tint: '#0277be',
  tintBright: '#0ea5e9',
  tintSoft: '#e0f2fe',
  onTint: '#ffffff',
  onTintSoft: '#075985',
  ok: '#047857',
  okFill: '#10b981',
  okSoft: '#dcfce7',
  warn: '#a14a06',
  warnSoft: '#fef3c7',
  danger: '#be123c',
  dangerSoft: '#ffe4e6',
  ink: '#1f2f57',
  keyStops: ['#0f93d8', '#0378bb', '#035f95'],
  enamel: {
    sky: ['#e9f6fe', '#cdeafb'],
    ok: ['#e7fbef', '#c9f2d9'],
    warn: ['#fff8e1', '#fdeab0'],
    danger: ['#fff0f2', '#fdd5db'],
  },
  shadow: {
    rest: '0 1px 2px rgba(15,35,60,0.06), 0 1px 1px rgba(15,35,60,0.03)',
    lift: '0 1px 1px rgba(15,35,60,0.09), 0 3px 6px -2px rgba(15,35,60,0.12), 0 12px 22px -12px rgba(15,35,60,0.22)',
    liftSm: '0 1px 1px rgba(15,35,60,0.12), 0 2px 4px -1px rgba(15,35,60,0.12)',
    well: 'inset 0 2px 4px rgba(15,35,60,0.13), inset 0 1px 1px rgba(15,35,60,0.10)',
    keyEdge: 'inset 0 1px 0 rgba(255,255,255,0.45), inset 0 -2px 0 rgba(0,30,60,0.3)',
    keyLift: '0 1px 1px rgba(2,50,95,0.35), 0 4px 10px -3px rgba(2,80,140,0.45)',
    float: '0 10px 30px rgba(15,35,60,0.16), 0 2px 6px rgba(15,35,60,0.08)',
  },
  hl: 'inset 0 1px 0 rgba(255,255,255,0.95)',
  groove: 'rgba(255,255,255,0.9)',
  scrim: 'rgba(10,20,35,0.36)',
};

export const dark: Palette = {
  dark: true,
  bg: '#0a111d',
  desk: ['#0c1420', '#080e17'],
  surface: '#121b2a',
  surface2: '#1a2536',
  surface3: '#233046',
  raised: ['#1b2739', '#141e2d'],
  raised2: ['#202d41', '#18233a'],
  paper: ['#1d2a3c', '#172234'],
  label: '#e9eef5',
  label2: '#a3afbf',
  label3: '#8b95a3',
  sep: 'rgba(233,238,245,0.1)',
  tint: '#38bdf8',
  tintBright: '#38bdf8',
  tintSoft: '#0c3550',
  onTint: '#06263a',
  onTintSoft: '#bae6fd',
  ok: '#4ade80',
  okFill: '#22c55e',
  okSoft: '#0f3a26',
  warn: '#fbbf24',
  warnSoft: '#3b2a09',
  danger: '#fb7185',
  dangerSoft: '#3f1220',
  ink: '#c9dcf5',
  keyStops: ['#4cc6f8', '#2bb0ef', '#1592d4'],
  enamel: {
    sky: ['#123f5e', '#0c3350'],
    ok: ['#134a31', '#0e3a26'],
    warn: ['#4a360c', '#3a2a09'],
    danger: ['#4d1828', '#3f1220'],
  },
  shadow: {
    rest: '0 0 0 1px rgba(255,255,255,0.04)',
    lift: '0 1px 1px rgba(0,0,0,0.5), 0 4px 8px -2px rgba(0,0,0,0.45), 0 14px 24px -12px rgba(0,0,0,0.6)',
    liftSm: '0 1px 1px rgba(0,0,0,0.55), 0 2px 4px -1px rgba(0,0,0,0.4)',
    well: 'inset 0 2px 5px rgba(0,0,0,0.55), inset 0 1px 1px rgba(0,0,0,0.4)',
    keyEdge: 'inset 0 1px 0 rgba(255,255,255,0.38), inset 0 -2px 0 rgba(0,35,70,0.28)',
    keyLift: '0 1px 1px rgba(0,0,0,0.6), 0 4px 12px -3px rgba(0,0,0,0.6)',
    float: '0 12px 34px rgba(0,0,0,0.5)',
  },
  hl: 'inset 0 1px 0 rgba(255,255,255,0.07)',
  groove: 'rgba(255,255,255,0.04)',
  scrim: 'rgba(0,0,0,0.55)',
};

/** Brand gradient used by the logo mark. */
export const BRAND_GRADIENT = ['#38bdf8', '#2563eb'] as const;

export const radius = { card: 16, list: 12, btn: 20, chip: 999, serial: 11 } as const;
