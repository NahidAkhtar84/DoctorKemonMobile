import type { TokenResponse } from '@/state/session';
import { api, ApiError } from './client';

export type Role = 'doctor' | 'user';

export type PhoneMeta = { available_roles: Role[]; is_registered: boolean };

/** Which accounts this phone holds. A 404 means a brand-new number (a new patient). */
export async function phoneMeta(phone: string): Promise<PhoneMeta | null> {
  try {
    return await api<PhoneMeta>('meta/', { query: { phone }, auth: false });
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}

export function sendOtp(phone: string, role: Role) {
  return api<unknown>('send-otp/', { method: 'POST', body: { phone, role }, auth: false });
}

export function verifyOtp(phone: string, otp: string, role: Role) {
  return api<TokenResponse>('verify-otp/', { method: 'POST', body: { phone, otp, role }, auth: false });
}
