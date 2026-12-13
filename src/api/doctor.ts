import { api } from './client';
import type { Appointment } from './scheduling';

/* ── Dashboard ─────────── */

export type DoctorStats = {
  today_total: number;
  month_total: number;
  attendance_rate: number;
  doctor_meet_rate: number;
  follow_ups_pending: number;
  per_chamber_month: { chamber_id: string; chamber_name: string; count: number }[];
  lifetime_earned: number;
  lifetime_paid: number;
  month_earned: number;
  month_paid: number;
  business_date?: string;
};
export const doctorStats = () => api<DoctorStats>('scheduling/doctor/stats/');

export type WeeklyReport = {
  patients_seen: number;
  follow_ups_created: number;
  reminders_sent: number;
  patients_returned: number;
  patients_not_returned: number;
  follow_ups_scheduled_next_7_days: number;
  period_start: string | null;
  period_end: string | null;
};
export const weeklyReport = () => api<WeeklyReport>('scheduling/doctor/weekly-report/');

export type DrillMetric = 'follow_ups_pending' | 'follow_ups_created' | 'patients_returned' | 'patients_not_returned';
export type DrillRow = {
  id: string;
  kind: 'appointment' | 'reminder';
  date: string;
  patient_name: string;
  patient_phone: string;
  chamber_name: string;
  serial_number: number | null;
  status: string | null;
  follow_up_date: string | null;
  follow_up_status: 'pending' | 'booked' | null;
  patient_openable: boolean;
  sent_at?: string | null;
};
export type DrillPage = { metric: DrillMetric; title?: string; description?: string; count: number; next: string | null; results: DrillRow[] };
export const drilldown = (metric: DrillMetric, page = 1) => api<DrillPage>('scheduling/doctor/stats/drilldown/', { query: { metric, page, page_size: 20 } });

/* ── Patients ─────────── */

export type PatientSort = 'date_desc' | 'date_asc' | 'name_asc' | 'name_desc';
export type PatientListRow = {
  phone: string;
  name: string;
  gender: 'M' | 'F' | 'O' | null;
  age: number | null;
  last_appointment_date: string | null;
  visit_count: number;
  has_account: boolean;
  access_status: 'PENDING' | 'APPROVED' | 'DECLINED' | 'REVOKED' | null;
};
export type PatientListPage = { count: number; page: number; page_size: number; results: PatientListRow[] };
export const doctorPatients = (q: { sort: PatientSort; page: number; search?: string }) =>
  api<PatientListPage>('scheduling/doctor/patients/', { query: { ...q, page_size: 20, search: q.search || undefined } });

export const requestHistoryAccess = (phone: string) =>
  api<{ status: string }>('scheduling/doctor/patients/access-request/', { method: 'POST', body: { phone } });

/* ── Earnings ─────────── */

export type Earnings = {
  from: string;
  to: string;
  appointments: (Appointment & { chamber_name?: string | null })[];
  summary: { total_consulted: number; total_earned: number; total_paid: number; total_unpaid: number; charity_count: number };
};
export const earnings = (from: string, to: string, chamberId?: string) =>
  api<Earnings>('scheduling/doctor/earnings/', { query: { from, to, chamber_id: chamberId } });

/* ── Reminders ─────────── */

export type Reminder = {
  id: string;
  event: string;
  type: string;
  status: string;
  when: string | null;
  patient_name: string;
  patient_phone: string;
  chamber_name: string | null;
  visit_date: string | null;
  follow_up_date: string | null;
  body: string;
};
export type ReminderTab = 'all' | 'sent' | 'scheduled';
export const reminders = (tab: ReminderTab, page = 1) =>
  api<{ count: number; results: Reminder[] }>('scheduling/doctor/reminders/', { query: { tab, page } });

export type HoldoutGroup = { patients: number; return_rate: number | null; unique_return_rate: number | null; due_patients: number; returned_patients: number };
export type Holdout = { holdout_percent: number; since: string; comparable: boolean; lift: { returns: number; unique: number } | null; reminded: HoldoutGroup; withheld: HoldoutGroup };
export const holdout = () => api<Holdout>('scheduling/doctor/reminders/holdout/', { query: { page_size: 1 } });

/* ── Chamber team & remarks ─────────── */

export type ChamberAssistant = { id: string; assistant_id: string; assistant_phone: string; assistant_name: string; is_active: boolean };
export const chamberAssistants = (chamberId: string) => api<ChamberAssistant[]>(`scheduling/chambers/${chamberId}/assistants/`);
export const addAssistant = (chamberId: string, phone: string) =>
  api<ChamberAssistant>(`scheduling/chambers/${chamberId}/assistants/`, { method: 'POST', body: { phone } });
export const removeAssistant = (chamberId: string, assistantUserId: string) =>
  api<void>(`scheduling/chambers/${chamberId}/assistants/${assistantUserId}/`, { method: 'DELETE' });

export type Remark = {
  appointment_id: string;
  serial_number: number;
  patient_name: string;
  events: { action: string; summary: string; created_at: string; actor_name: string | null; actor_role: string | null }[];
};
export const remarks = (chamberId: string, date: string) => api<Remark[]>(`scheduling/chambers/${chamberId}/appointments/negative-activity/`, { query: { date } });

/* ── Reviews & profile views ─────────── */

export type ReviewStats = {
  total_average_rating: number | null;
  total_reviews_count: number;
  recommend_percent: number | null;
  recommend_count: number;
  chamber_experience_avg: number | null;
  chamber_experience_count: number;
  symptom_outcomes: { id: string; name_en: string; name_bn: string; improved_percent: number; review_count: number }[];
};
export const reviewStats = (profileId: string) => api<ReviewStats>('reviews/doctor-stats/', { query: { user_profile_id: profileId } });

export type ReviewItem = {
  id: string;
  reviewer: { id: string | null; full_name: string } | null;
  chamber_name: string | null;
  chamber_experience_rating: number | null;
  average_rating: number | null;
  cured_by_treatment: boolean | null;
  followed_prescription: string | null;
  is_recommended_to_others: boolean | null;
  comments: string | null;
  follow_up_comment: string | null;
  symptoms: { id: string; name: string; name_bn: string }[];
  is_anonymous_review: boolean;
  is_prescription_verified: boolean;
  doctor_reply: string | null;
  created_at: string;
};
export const doctorReviews = (profileId: string, page = 1) =>
  api<{ count: number; next: string | null; results: ReviewItem[] }>('reviews/', { query: { user_profile_id: profileId, page, page_size: 10 } });

export type ViewsDashboard = {
  date_from: string;
  date_to: string;
  total_views: number;
  unique_viewers: number;
  total_views_all_time: number;
  unique_viewers_all_time: number;
  by_date: { date: string; count: number }[];
  by_device: { device: string; count: number }[];
  by_location: { division: string | null; district: string | null; city: string | null; country: string | null; count: number }[];
  top_queries?: { query: string; count: number }[];
};
export const viewsDashboard = (start: string, end: string) => api<ViewsDashboard>('analytics/me/dashboard/', { query: { start_date: start, end_date: end } });

/* ── Subscription ─────────── */

export type Package = {
  id: string;
  name: string;
  tagline: string | null;
  duration_days: number;
  price: string;
  offer_price: string | null;
  effective_price: string;
  has_offer: boolean;
  note: string | null;
  is_popular: boolean;
  features: { id: string; text: string }[];
};
export type PurchaseRequest = { id: string; status: string; package: Package | string; provider: string; sender_phone: string; created_at: string };
export type Subscription = {
  is_active: boolean;
  gate_enabled: boolean;
  package: Package | null;
  last_package: Package | null;
  ends_at: string | null;
  covered_until: string | null;
  days_remaining: number;
  in_grace_period: boolean;
  renewal_warning: boolean;
  queued_count: number;
  can_purchase: boolean;
  pending_request: PurchaseRequest | null;
};
export const mySubscription = () => api<Subscription>('subscriptions/me/');
export const packages = () => api<Package[] | { results: Package[] }>('subscriptions/packages/').then((r) => (Array.isArray(r) ? r : r.results));
export const paymentInfo = () => api<{ payment_number: string; support_numbers: string[]; providers: { value: string; label: string }[] }>('subscriptions/payment-info/');
export const requestPurchase = (body: { package: string; provider: string; sender_phone: string }) =>
  api<PurchaseRequest>('subscriptions/purchase-requests/', { method: 'POST', body });

/* ── Own profile ─────────── */

export type MyDoctorProfile = {
  id: string;
  slug: string | null;
  user: { name_en: string; name_bn: string | null; is_verified?: boolean } | null;
  bmdc_number: string | null;
  business_phone: string | null;
  business_email: string | null;
  bio: string | null;
  year_of_experience: number | null;
  mbbs_or_bds: string | null;
  mbbs_or_bds_institution: { name_en: string } | string | null;
  mbbs_or_bds_passing_year: number | null;
  show_bmdc_number: boolean;
  show_medical_college_beside_name: boolean;
  profile_completion_percentage: number;
  mark_as_completed: boolean;
  higher_qualifications: { id: string; qualification_name: { name: string } | null; specialization: { name?: string; name_en?: string } | null; institution: string | null; year: number | null }[];
  fellowships_trainings: { id: string; title?: string | null; title_en?: string | null; institution: string | null; year: number | null }[];
  chamber_details: { id: string; chamber_name: string; is_primary: boolean; address: string; visiting_info: { day: string; visiting_hours_from: string; visiting_hours_to: string }[] }[];
};
export const myDoctorProfile = () => api<MyDoctorProfile>('doctor-profiles/me/');
export const saveMyDoctorProfile = (patch: Record<string, unknown>) => api<MyDoctorProfile>('doctor-profiles/me/', { method: 'PATCH', body: patch });
