import { api } from './client';
import type { Page } from './scheduling';

type Named = { id: string; name_en: string; name_bn: string | null };

export type DoctorCard = {
  id: string;
  slug: string;
  seed_name: string | null;
  seed_name_bn: string | null;
  name_prefix_bn: string | null;
  user: { name_en: string; name_bn: string | null; is_verified: boolean } | null;
  mbbs_or_bds: string | null;
  is_linked: boolean;
  accepts_online_booking: boolean;
  specializations: (Named & { name?: string })[] | null;
  chamber_details: {
    id: string;
    chamber_name: string;
    is_primary: boolean;
    address: string;
    city: Named | null;
    district: Named | null;
    visiting_info: { day: string; visiting_hours_from: string; visiting_hours_to: string }[];
    new_patient_fee: number | null;
  }[];
};

export type SearchFilters = { specialization_group_ids?: string; division_id?: string; district_id?: string };

export const searchDoctors = (search: string, page = 1, filters: SearchFilters = {}) =>
  api<Page<DoctorCard>>('doctor-profiles/search/', { query: { search, page, ...filters }, auth: false });

export type Place = { id: string; name_en: string; name_bn: string | null };
const list = <T,>(r: T[] | Page<T>) => (Array.isArray(r) ? r : r.results);
export const specializationGroups = () => api<Page<Place> | Place[]>('specialization-groups/', { query: { page: 1, page_size: 100 }, auth: false }).then(list);
export const divisions = () => api<Page<Place> | Place[]>('divisions/', { query: { page: 1, page_size: 100 }, auth: false }).then(list);
export const districts = (divisionId: string) => api<Page<Place> | Place[]>('districts/', { query: { division_id: divisionId, page: 1, page_size: 100 }, auth: false }).then(list);

/** "ডাঃ <name>" — patient-facing names always carry the Bangla prefix. */
export function doctorNameBn(d: DoctorCard): string {
  const name = d.user?.name_bn || d.seed_name_bn || d.user?.name_en || d.seed_name || '';
  const prefix = d.name_prefix_bn?.trim() || 'ডাঃ';
  return name.startsWith(prefix) ? name : `${prefix} ${name}`;
}

export type VisitingInfo = { day: string; visiting_hours_from: string; visiting_hours_to: string };

export type Chamber = DoctorCard['chamber_details'][number] & {
  is_active: boolean;
  phone: string;
  open_to_take_appointment: boolean;
  health_care_facility: { id: string; name_en: string; name_bn: string | null } | null;
  old_patient_fee: number | null;
};

export type DoctorProfile = Omit<DoctorCard, 'chamber_details'> & {
  is_seeded: boolean;
  year_of_experience: number | null;
  bio: string | null;
  canonical_url: string | null;
  current_working_position_bn: string | null;
  current_working_place_bn: string | null;
  higher_qualifications: { qualification_name: { name: string } | null }[];
  chamber_details: Chamber[];
};

export const doctorProfile = (id: string) => api<DoctorProfile>(`doctor-profiles/${id}/`, { auth: false });

/** Same rule as the web profile: a real (claimed) doctor, booking switched on, and a schedule. */
export function canBook(d: Pick<DoctorProfile, 'user' | 'is_seeded' | 'is_linked'>, c: Chamber): boolean {
  const registered = !!d.user && (!d.is_seeded || d.is_linked);
  return registered && c.open_to_take_appointment && c.visiting_info.length > 0;
}

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/**
 * The next session dates this chamber sits on, from its visiting days (mirrors
 * the web's ChamberQuickBook). The server re-validates the chosen date.
 */
export function nextSessionDates(visiting: VisitingInfo[], count = 8, windowDays = 30): string[] {
  const days = new Set(visiting.map((v) => v.day));
  const out: string[] = [];
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  const p = (n: number) => String(n).padStart(2, '0');
  for (let i = 0; i < windowDays && out.length < count; i += 1) {
    if (days.size === 0 || days.has(DAY_NAMES[d.getDay()])) out.push(`${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`);
    d.setDate(d.getDate() + 1);
  }
  return out;
}

export function weekdayName(iso: string): string {
  const [y, m, dd] = iso.split('-').map(Number);
  return DAY_NAMES[new Date(y, m - 1, dd).getDay()];
}

export type BookingResult = {
  already_booked: boolean;
  detail: string;
  booked_appointment: { id: string; appointment_date: string; serial_number: number };
};

export const bookSerial = (
  chamberId: string,
  body: { appointment_date: string; patient_name: string; patient_phone: string; patient_gender?: string; patient_age?: number | null },
) => api<BookingResult>(`scheduling/chambers/${chamberId}/book/`, { method: 'POST', body, auth: false });
