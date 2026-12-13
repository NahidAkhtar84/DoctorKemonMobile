import { create } from 'zustand';

import { deleteItem, getItem, setItem } from './secure';

/** Which app the signed-in account opens. An assistant is a 'user' with is_doctor_assistant. */
export type AppKind = 'doctor' | 'assistant' | 'patient';

export type SessionUser = {
  id: string;
  phone: string;
  role: 'doctor' | 'user';
  kind: AppKind;
  nameEn: string;
  nameBn: string;
  doctorProfileId: string | null;
  /** False while staff verify a new doctor's BMDC; absent on old saved sessions (treated as verified). */
  verified?: boolean;
};

/** Shape of build_token_response (apps/users/services/otp_service.py). */
export type TokenResponse = {
  id: string;
  access: string;
  refresh: string;
  role: string;
  full_name_en: string;
  full_name_bn: string;
  doctor_profile_id: string | null;
  is_registered: boolean;
  is_verified: boolean;
  is_doctor_assistant: boolean;
};

type State = {
  ready: boolean;
  access: string | null;
  refresh: string | null;
  user: SessionUser | null;
  hydrate: () => Promise<void>;
  signIn: (t: TokenResponse, phone: string) => Promise<void>;
  setTokens: (access: string, refresh?: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const K_ACCESS = 'dk.access';
const K_REFRESH = 'dk.refresh';
const K_USER = 'dk.user';

export function kindOf(t: Pick<TokenResponse, 'role' | 'is_doctor_assistant'>): AppKind {
  if (t.role === 'doctor') return 'doctor';
  return t.is_doctor_assistant ? 'assistant' : 'patient';
}

export const useSession = create<State>((set) => ({
  ready: false,
  access: null,
  refresh: null,
  user: null,

  hydrate: async () => {
    const [access, refresh, user] = await Promise.all([getItem(K_ACCESS), getItem(K_REFRESH), getItem(K_USER)]);
    let parsed: SessionUser | null = null;
    try {
      parsed = user ? (JSON.parse(user) as SessionUser) : null;
    } catch {
      parsed = null;
    }
    set({ ready: true, access, refresh, user: refresh ? parsed : null });
  },

  signIn: async (t, phone) => {
    const user: SessionUser = {
      id: String(t.id),
      phone,
      role: t.role === 'doctor' ? 'doctor' : 'user',
      kind: kindOf(t),
      nameEn: t.full_name_en,
      nameBn: t.full_name_bn,
      doctorProfileId: t.doctor_profile_id,
      verified: t.is_verified !== false,
    };
    await Promise.all([setItem(K_ACCESS, t.access), setItem(K_REFRESH, t.refresh), setItem(K_USER, JSON.stringify(user))]);
    set({ access: t.access, refresh: t.refresh, user });
  },

  setTokens: async (access, refresh) => {
    await setItem(K_ACCESS, access);
    if (refresh) await setItem(K_REFRESH, refresh);
    set((s) => ({ access, refresh: refresh ?? s.refresh }));
  },

  signOut: async () => {
    await Promise.all([deleteItem(K_ACCESS), deleteItem(K_REFRESH), deleteItem(K_USER)]);
    set({ access: null, refresh: null, user: null });
  },
}));
