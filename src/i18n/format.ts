import type { Lang } from '@/theme';

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';

/** Latin digits → Bangla digits. Everything else passes through. */
export function bnDigits(v: string | number): string {
  return String(v).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

/** Digits in the role's script: Latin for the doctor, Bangla for everyone else. */
export function num(v: string | number, lang: Lang): string {
  return lang === 'bn' ? bnDigits(v) : String(v);
}

export function taka(amount: number | string | null | undefined, lang: Lang): string {
  const n = Math.round(Number(amount ?? 0));
  const s = n.toLocaleString('en-IN');
  return '৳' + num(s, lang);
}

const BN_WEEKDAYS = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];
const BN_MONTHS = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
const EN_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Parses an API date (YYYY-MM-DD) as a local calendar date. */
export function parseDay(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function todayISO(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** "Sun 29 Nov" / "রবিবার ২৯ নভেম্বর" */
export function dayLabel(iso: string, lang: Lang): string {
  const d = parseDay(iso);
  if (lang === 'en') return `${EN_WEEKDAYS[d.getDay()]} ${d.getDate()} ${EN_MONTHS[d.getMonth()]}`;
  return `${BN_WEEKDAYS[d.getDay()]} ${bnDigits(d.getDate())} ${BN_MONTHS[d.getMonth()]}`;
}

/** "আজ" / "আগামীকাল" / weekday, for the patient's slip. */
export function relativeDayBn(iso: string): string {
  const today = parseDay(todayISO()).getTime();
  const diff = Math.round((parseDay(iso).getTime() - today) / 86400000);
  if (diff === 0) return 'আজ';
  if (diff === 1) return 'আগামীকাল';
  return BN_WEEKDAYS[parseDay(iso).getDay()];
}

/** "HH:MM" → "সন্ধ্যা ৬টা" style for Bangla, "6:00 pm" for English. */
export function clock(hhmm: string | null | undefined, lang: Lang): string {
  if (!hhmm) return '';
  const [h, m] = hhmm.split(':').map(Number);
  if (lang === 'en') {
    const h12 = h % 12 || 12;
    return `${h12}${m ? ':' + String(m).padStart(2, '0') : ''} ${h < 12 ? 'am' : 'pm'}`;
  }
  const part = h < 5 ? 'রাত' : h < 12 ? 'সকাল' : h < 15 ? 'দুপুর' : h < 18 ? 'বিকাল' : h < 20 ? 'সন্ধ্যা' : 'রাত';
  const h12 = h % 12 || 12;
  return `${part} ${bnDigits(h12)}${m ? ':' + bnDigits(String(m).padStart(2, '0')) : 'টা'}`;
}

/** "আজকের" / "আগামীকালের" / "মঙ্গলবারের", for "… সিরিয়াল নিন". */
export function dayPossessiveBn(iso: string): string {
  const rel = relativeDayBn(iso);
  if (rel === 'আজ') return 'আজকের';
  if (rel === 'আগামীকাল') return 'আগামীকালের';
  return `${rel}ের`;
}

/** Short date chip parts: weekday, day number, month — Bangla. */
export function dateChipBn(iso: string): { top: string; mid: string; bottom: string } {
  const d = parseDay(iso);
  const rel = relativeDayBn(iso);
  return {
    top: BN_WEEKDAYS[d.getDay()].replace('বার', ''),
    mid: bnDigits(d.getDate()),
    bottom: rel === 'আজ' || rel === 'আগামীকাল' ? rel : BN_MONTHS[d.getMonth()],
  };
}
