import { api } from './client';

export type Status = 'SCHEDULED' | 'ATTENDED' | 'CONSULTED' | 'DOCTOR_MET' | 'NOT_ATTENDED' | 'CANCELLED';

export type Appointment = {
  id: string;
  chamber_id: string;
  appointment_date: string;
  serial_number: number;
  patient_name: string;
  patient_phone: string;
  patient_gender: 'M' | 'F' | 'O' | null;
  patient_age: number | null;
  is_returning: boolean;
  appointment_time: string | null;
  status: Status;
  called_at: string | null;
  follow_up_date: string | null;
  fees_paid: boolean;
  fee_type: string | null;
  fee_amount: string | null;
  prescription_count: number | null;
  patient_contact_phone?: string | null;
  is_time_manually_set?: boolean;
  notes?: string | null;
  follow_up_status?: 'pending' | 'booked' | null;
  is_charity?: boolean;
  charity_comment?: string | null;
  assistant_note?: string | null;
  booked_from_id?: string | null;
  booked_by_patient?: boolean;
  has_negative_activity?: boolean;
  weight_kg?: number | string | null;
  height_cm?: number | string | null;
  pulse_bpm?: number | null;
  blood_pressure?: string | null;
  chamber_name?: string;
};

export type FeeType = 'new_patient' | 'old_patient' | 'other';

export type QueueChamber = {
  id: string;
  chamber_name: string;
  visiting_days: string[];
  sits_today: boolean;
  next_available_date: string | null;
  is_primary: boolean;
};

export type QueueContext = {
  today: string;
  default_chamber_id: string | null;
  default_date: string;
  is_today: boolean;
  chambers: QueueChamber[];
};

export const CONSULTED: Status[] = ['CONSULTED', 'DOCTOR_MET'];

export const queueContext = () => api<QueueContext>('scheduling/queue-context/');

export const dayAppointments = (chamberId: string, date: string) =>
  api<Appointment[]>(`scheduling/chambers/${chamberId}/appointments/`, { query: { date } });

export const updateAppointment = (id: string, patch: Partial<Appointment>) =>
  api<Appointment>(`scheduling/appointments/${id}/`, { method: 'PATCH', body: patch });

export const callNext = (chamberId: string, date: string) =>
  api<{ finished: Appointment | null; now: Appointment | null }>(`scheduling/chambers/${chamberId}/call-next/`, {
    method: 'POST',
    body: { date },
  });

/** Splits a day's list into the queue's sections. "Now serving" = ATTENDED with called_at. */
export function sections(list: Appointment[]) {
  const live = list.filter((a) => a.status !== 'CANCELLED');
  const bySerial = (a: Appointment, b: Appointment) => a.serial_number - b.serial_number;
  const serving =
    live
      .filter((a) => a.status === 'ATTENDED' && a.called_at)
      .sort((a, b) => (b.called_at ?? '').localeCompare(a.called_at ?? ''))[0] ?? null;
  const waiting = live.filter((a) => a.status === 'ATTENDED' && !a.called_at).sort(bySerial);
  const booked = live.filter((a) => a.status === 'SCHEDULED' || a.status === 'NOT_ATTENDED').sort(bySerial);
  const done = live.filter((a) => CONSULTED.includes(a.status)).sort(bySerial);
  const collected = live
    .filter((a) => a.fees_paid)
    .reduce((sum, a) => sum + Number(a.fee_amount ?? 0), 0);
  return { serving, waiting, booked, done, total: live.length, collected };
}

/* ── Patient ─────────────────────────────────────────────── */

export type PatientAppointment = {
  id: string;
  chamber_id: string;
  chamber_name: string;
  doctor_name: string | null;
  chamber_address: string | null;
  appointment_date: string;
  serial_number: number;
  appointment_time: string | null;
  appointment_time_to: string | null;
  status: Status;
  follow_up_date: string | null;
  fees_paid: boolean;
  can_review: boolean;
  can_book_follow_up: boolean;
};

export type Page<T> = { count: number; next: string | null; previous: string | null; results: T[] };

export const patientAppointments = (section: 'upcoming' | 'history', page = 1) =>
  api<Page<PatientAppointment>>('scheduling/patient/appointments/', { query: { section, page, page_size: 10 } });

export type QueueState = {
  appointment_id: string;
  serial_number: number;
  now_serving: number | null;
  ahead: number;
  state: 'waiting' | 'your_turn' | 'done' | 'cancelled';
};

export const patientQueue = (id: string) => api<QueueState>(`scheduling/patient/appointments/${id}/queue/`);

/* ── Add patient (doctor / assistant) ───────────────────── */

export type PatientSuggestion = {
  phone: string;
  name: string | null;
  source: 'appointment' | 'user';
  gender: 'M' | 'F' | 'O' | '';
  age_years: number | null;
};

/** Past patients whose phone starts with `prefix` (min 3 chars), for autofill. */
export const searchPatients = (prefix: string, chamberId: string) =>
  api<PatientSuggestion[]>('scheduling/patients/search/', { query: { q: prefix, chamber_id: chamberId } });

export type NewAppointment = {
  appointment_date: string;
  patient_name: string;
  patient_phone: string;
  patient_gender?: 'M' | 'F' | '';
  patient_age?: number | null;
  /** Set after the user confirms booking on a day the chamber normally does not sit. */
  confirm_inactive_day?: boolean;
};

export const createAppointment = (chamberId: string, body: NewAppointment) =>
  api<Appointment>(`scheduling/chambers/${chamberId}/appointments/`, { method: 'POST', body });

/** Cancels (status CANCELLED); used by the add snackbar's Undo. */
export const cancelAppointment = (id: string) => api<void>(`scheduling/appointments/${id}/`, { method: 'DELETE' });

// --- Doctor: patient history, prescriptions, follow-up ---

export type Rx = { id: string; source: 'doctor' | 'patient'; url: string | null; name: string; content_type: string; can_delete: boolean };

export type PatientVisit = {
  id: string;
  appointment_date: string;
  status: Status;
  is_mine: boolean;
  doctor_name: string | null;
  chamber_name: string;
  weight_kg: number | null;
  height_cm: number | null;
  pulse_bpm: number | null;
  blood_pressure: string | null;
  notes: string | null;
  follow_up_date: string | null;
  follow_up_notes: string | null;
  follow_up_status: 'booked' | 'pending' | null;
  prescriptions: Rx[];
};

export type PatientDetail = {
  patient: { phone: string; name: string; gender: 'M' | 'F' | 'O' | null; age: number | null; has_account: boolean };
  access: { status: 'NO_ACCOUNT' | 'NONE' | 'PENDING' | 'APPROVED' | 'DECLINED' | 'REVOKED'; can_request: boolean };
  features: { prescription_upload: boolean };
  visits: PatientVisit[];
};

/** A consulted patient's visits with this doctor (404 before the first consultation). */
export const patientDetail = (phone: string) => api<PatientDetail>('scheduling/doctor/patients/detail/', { query: { phone } });

export const attachAppointmentRx = (appointmentId: string, fileIds: string[]) =>
  api<{ prescriptions: Rx[]; upload_enabled: boolean }>(`scheduling/appointments/${appointmentId}/prescriptions/`, {
    method: 'POST',
    body: { file_ids: fileIds },
  });

/** Next sitting at the chamber on or after today + N days. */
export const followUpSuggest = (chamberId: string, days: number) =>
  api<{ follow_up_date: string }>(`scheduling/chambers/${chamberId}/follow-up-suggest/`, { query: { days } });

/* ── Chamber day: settings, metrics, follow-ups, history ─────────── */

export type ChamberSettings = {
  slot_interval_minutes: number;
  default_session_start_time: string | null;
  open_to_take_appointment: boolean;
  new_patient_fee: string | null;
  old_patient_fee: string | null;
  other_fee_default: string | null;
  returning_threshold_days: number;
  chamber_name: string;
  visiting_hours: { day: string; visiting_hours_from: string; visiting_hours_to: string }[];
};

export const chamberSettings = (chamberId: string) => api<ChamberSettings>(`scheduling/chambers/${chamberId}/settings/`);
export const saveChamberSettings = (chamberId: string, patch: Partial<ChamberSettings>) =>
  api<ChamberSettings>(`scheduling/chambers/${chamberId}/settings/`, { method: 'PATCH', body: patch });

export type DayMetrics = {
  date: string;
  bookings: number;
  new_count: number;
  returning_count: number;
  consulted: number;
  waiting: number;
  not_arrived: number;
  cancelled: number;
  collected: number;
};

export const dayMetrics = (chamberId: string, date: string) =>
  api<DayMetrics>(`scheduling/chambers/${chamberId}/day-metrics/`, { query: { date } });

/** Pending follow-ups from today on; with `date`, the ones due that day (booked too when includeBooked). */
export const chamberFollowUps = (chamberId: string, opts: { date?: string; includeBooked?: boolean } = {}) =>
  api<Appointment[]>(`scheduling/chambers/${chamberId}/follow-ups/`, {
    query: { date: opts.date, include_booked: opts.includeBooked ? 'true' : undefined },
  });

/** Books the follow-up on the source visit's follow_up_date; returns the new appointment. */
export const bookFollowUpFor = (appointmentId: string) =>
  api<Appointment>(`scheduling/appointments/${appointmentId}/book-follow-up/`, { method: 'POST', body: {} });

export type HistoryQuery = {
  range?: 'all';
  from?: string;
  to?: string;
  page?: number;
  page_size?: number;
  date?: string;
  q?: string;
  status?: string;
  gender?: 'M' | 'F' | 'O';
  returning?: 'true' | 'false';
};

export type HistoryDay = { date: string; count: number; attended: number; consulted: number; booked: number };

export type HistoryPage = {
  from: string;
  to: string;
  focus_date: string | null;
  histogram: HistoryDay[];
  results: Appointment[];
  count: number;
  page: number;
  page_size: number;
  num_pages: number;
};

export const chamberHistory = (chamberId: string, q: HistoryQuery) =>
  api<HistoryPage>(`scheduling/chambers/${chamberId}/appointments/history/`, { query: { page_size: 20, ...q } });

/** Doctor-wide history across chambers (same shape). */
export const doctorHistory = (q: HistoryQuery & { chamber_id?: string }) =>
  api<HistoryPage>('scheduling/doctor/appointments/history/', { query: { page_size: 20, ...q } });

export const appointmentRx = (appointmentId: string) =>
  api<{ prescriptions: Rx[]; upload_enabled: boolean }>(`scheduling/appointments/${appointmentId}/prescriptions/`);

export const deleteAppointmentRx = (appointmentId: string, docId: string) =>
  api<{ prescriptions: Rx[] }>(`scheduling/appointments/${appointmentId}/prescriptions/${docId}/`, { method: 'DELETE' });

/* ── Patient: access requests, tokens ─────────── */

export type AccessRequest = {
  id: string;
  doctor_name: string;
  status: 'PENDING' | 'APPROVED' | 'DECLINED' | 'REVOKED';
  requested_at: string;
  decided_at: string | null;
};

export const historyAccessRequests = () => api<AccessRequest[]>('scheduling/patient/history-access/');
export const decideHistoryAccess = (id: string, action: 'approve' | 'decline' | 'revoke') =>
  api<{ id: string; status: AccessRequest['status'] }>(`scheduling/patient/history-access/${id}/`, { method: 'POST', body: { action } });

export const patientUpcoming = () => api<PatientAppointment[] | Page<PatientAppointment>>('scheduling/patient/appointments/', { query: { section: 'upcoming' } });
