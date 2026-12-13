import { api } from './client';

export type FollowedPrescription = 'yes' | 'no' | 'partial';

/** review_payload() in apps/reviews/form_views.py. */
export type VisitReview = {
  chamber_experience_rating: number | null;
  is_recommended_to_others: boolean | null;
  cured_by_treatment: boolean | null;
  followed_prescription: FollowedPrescription | null;
  follow_up_comment: string | null;
  form1_submitted_at: string | null;
  form2_submitted_at: string | null;
};

export type VisitRx = { id: string; url: string | null; name: string; content_type: string; from_doctor?: boolean };

export type Visit = {
  appointment_id: string;
  parent_id: string | null;
  doctor_name: string;
  chamber_name: string;
  appointment_date: string;
  follow_up_date: string | null;
  can_book_follow_up: boolean;
  status: string;
  prescriptions: VisitRx[];
  review: VisitReview | null;
};

export type Paged<T> = { count: number; next: string | null; previous: string | null; results: T[] };

/** The patient's consulted visits, newest first, 10 a page. */
export function medicalHistory(page: number) {
  return api<Paged<Visit>>('reviews/medical-history/', { query: { page } });
}

export type ReviewPatch = Partial<Pick<VisitReview, 'chamber_experience_rating' | 'is_recommended_to_others' | 'cured_by_treatment' | 'followed_prescription' | 'follow_up_comment'>>;

/** Autosave: any subset of answers; null clears one. */
export function saveReview(appointmentId: string, patch: ReviewPatch) {
  return api<{ review: VisitReview }>(`reviews/appointment/${appointmentId}/review/`, { method: 'PATCH', body: patch });
}

/** Patient's own prescription photo, attached to that visit's review. */
export function attachVisitRx(appointmentId: string, fileIds: (string | number)[]) {
  return api<{ prescriptions: VisitRx[] }>(`reviews/appointment/${appointmentId}/prescription/`, { method: 'POST', body: { file_ids: fileIds } });
}

// --- Follow-up booking: same token + page the reminder SMS links to ---

export type BookedFollowUp = { id: string; appointment_date: string; serial_number: number };

export type FollowUpInfo = {
  doctor_name: string;
  chamber_name: string;
  chamber_address: string;
  follow_up_notes: string;
  suggested_date: string | null;
  suggested_date_is_past: boolean;
  default_date: string | null;
  available_dates: string[];
  already_booked: boolean;
  booked_appointment: BookedFollowUp | null;
};

export async function followUpInfo(appointmentId: string) {
  const { token } = await api<{ token: string }>(`scheduling/appointments/${appointmentId}/booking-token/`);
  const info = await api<FollowUpInfo>(`scheduling/follow-up/book/${token}/`, { auth: false });
  return { token, info };
}

export function bookFollowUp(token: string, date: string) {
  return api<{ already_booked: boolean; booked_appointment: BookedFollowUp }>(`scheduling/follow-up/book/${token}/`, {
    method: 'POST',
    body: { appointment_date: date },
    auth: false,
  });
}

/** Removes one of the patient's own prescription photos from a visit. */
export function deleteVisitRx(appointmentId: string, docId: string) {
  return api<{ prescriptions?: VisitRx[] } | null>(`reviews/appointment/${appointmentId}/prescription/${docId}/`, { method: 'DELETE' });
}
