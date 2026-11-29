/**
 * Canonical Bangladesh phone handling, mirroring doctor-kemon-web/lib/phone.ts.
 * Wire format is always +880XXXXXXXXXX; the UI edits the bare 10-digit local part.
 */

export function toLocalDigits(raw: string): string {
  let local = (raw || '').replace(/\D/g, '');
  if (local.startsWith('880')) local = local.slice(3);
  if (local.startsWith('0')) local = local.slice(1);
  return local.slice(0, 10);
}

export function toInternationalBDPhone(raw: string): string {
  const local = toLocalDigits(raw);
  return local ? `+880${local}` : '';
}

export function isValidBDPhone(raw: string): boolean {
  return /^1[3-9]\d{8}$/.test(toLocalDigits(raw));
}

/** "1712345678" → "1712 345678" for display. */
export function groupLocal(local: string): string {
  return local.length > 4 ? `${local.slice(0, 4)} ${local.slice(4)}` : local;
}
