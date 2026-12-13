import type { TokenResponse } from '@/state/session';
import { api, ApiError } from './client';

export type Role = 'doctor' | 'user';

export type PhoneMeta = { available_roles: Role[]; is_registered: boolean };

/**
 * Which accounts this phone holds, and whether the one for `role` has finished
 * signing up. A 404 means there is no account for that role yet (or, without
 * a role, a brand-new number); its body still lists the roles that do exist.
 */
export async function phoneMeta(phone: string, role?: Role): Promise<PhoneMeta> {
  try {
    const m = await api<PhoneMeta>('meta/', { query: { phone, role }, auth: false });
    return { available_roles: m.available_roles ?? [], is_registered: !!m.is_registered };
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) {
      const roles = (e.data?.available_roles as Role[] | undefined) ?? [];
      return { available_roles: roles, is_registered: false };
    }
    throw e;
  }
}

/** send-otp success body (apps/users/services/otp_service.py). */
export type OtpSent = {
  action: 'login' | 'registration';
  expires_in_seconds: number;
  resend_after_seconds: number;
  daily_remaining?: number;
};

/**
 * Error codes send-otp and verify-otp answer with. Cooldown and daily-limit
 * come back as 429 with `retry_after_seconds` beside them.
 */
export const OtpError = {
  cooldown: 'cooldown_active',
  dailyLimit: 'daily_limit_exceeded',
  smsFailed: 'sms_delivery_failed',
  invalid: 'invalid_otp',
  expired: 'expired_otp',
  noUser: 'user_not_found',
  badPhone: 'invalid_phone',
} as const;

export function sendOtp(phone: string, role: Role) {
  return api<OtpSent>('send-otp/', { method: 'POST', body: { phone, role }, auth: false });
}

/** Sign-up details. Sent with the code only when the account is new. */
export type Registration = {
  name_en: string;
  name_bn?: string;
  bmdc_number?: string;
  email?: string;
  consent_info_true: boolean;
  consent_terms: boolean;
};

export function verifyOtp(phone: string, otp: string, role: Role, registration?: Registration) {
  return api<TokenResponse>('verify-otp/', { method: 'POST', body: { phone, otp, role, ...registration }, auth: false });
}

/* ── Own account (me/) ─────────── */

export type Me = {
  id: string;
  phone: string;
  role: string;
  available_roles: Role[];
  email: string | null;
  gender: 'M' | 'F' | 'O' | null;
  age: number | null;
  name_en: string | null;
  name_bn: string | null;
};
export const getMe = () => api<Me>('me/');
export const saveMe = (patch: Partial<Pick<Me, 'name_en' | 'name_bn' | 'email' | 'gender' | 'age'>>) => api<Me>('me/', { method: 'PATCH', body: patch });
