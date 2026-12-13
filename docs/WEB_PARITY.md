# Web → app feature parity

Every doctor, assistant and patient feature of `doctor-kemon-web`, the backend
endpoint behind it (all under `/api/v1/`), and where it lives in the app.
Out of scope: staff tools (`/admin`, `/agent`) and marketing or legal pages
(the app links to the website for those). `[x]` = in the app, `[~]` = partly.

Search-filter note: the app offers specialty and division/district; hospital and area (city + sub-area) filters are web-only.

## Doctor (English)

Tabs: **Today** · **Patients** · **Follow-ups** · **Insights** · **More**.
Gate: `subscriptions/me/` — when `gate_enabled && !is_active` every doctor screen but Subscription shows a lock
with "See plans" (the server enforces it too). `renewal_warning` → a thin banner.

- [x] **Today / queue** — `scheduling/queue-context/`, `chambers/{id}/appointments/?date`, `chambers/{id}/settings/`,
  `chambers/{id}/day-metrics/?date`. Day picker (today−365 … +60, closed days dimmed), chamber picker,
  metrics strip, add patient, now-serving + call next (app-only).
- [x] **Appointment sheet** (row tap): arrived ⇄ scheduled, consulted ⇄ arrived (needs arrived), fees paid (needs arrived),
  time (`appointment_time`, `is_time_manually_set`), fee type/amount/charity (prefill from settings; charity when below
  standard), prescriptions (`appointments/{id}/prescriptions/` GET/POST, `…/{doc}/` DELETE, upload `files/prescriptions/upload/`),
  follow-up (7/14/30/90/180/custom → `chambers/{id}/follow-up-suggest/?days`; PATCH `follow_up_date`, clear = null;
  booked → read-only chip), edit details (name, phone, contact phone, gender, age, notes, assistant_note), cancel (DELETE,
  two taps). Badges: returning, booked-by-patient (existing / platform-acquired), negative activity. All PATCH `appointments/{id}/`.
- [x] **Follow-ups due today** — `chambers/{id}/follow-ups/?date&include_booked=true`; book `appointments/{id}/book-follow-up/`.
- [x] **Assistants** — `chambers/{id}/assistants/` GET/POST `{phone}`, DELETE `…/{assistant_user_id}/`; search `scheduling/users/search/?q`.
- [x] **Remarks** — `chambers/{id}/appointments/negative-activity/?date` (read-only events).
- [x] **History** — `scheduling/doctor/appointments/history/` (`range=all|from,to`, `date` focus, `q`, `status`, `gender`,
  `returning`, `chamber_id`, page). Presets 30/60/90 (default)/this month/all. Histogram, grouped by date, rows open the sheet.
- [x] **Patients** — `scheduling/doctor/patients/?sort=date_desc|date_asc|name_asc|name_desc&search&from&to&page&page_size`.
- [x] **Patient detail** — `scheduling/doctor/patients/detail/?phone`. Done: scope All/Mine (APPROVED only), access request
  `scheduling/doctor/patients/access-request/ {phone}`, Rx upload/delete per visit (`features.prescription_upload && is_mine && arrived+`).
- [x] **Follow-ups** — tabs Due (`chambers/{id}/follow-ups/`, book / cancel = PATCH null) · Created · Came back · Still to reach
  (`scheduling/doctor/stats/drilldown/?metric=follow_ups_created|patients_returned|patients_not_returned&from&to&page`).
- [x] **Insights (dashboard)** — `scheduling/doctor/stats/`, `scheduling/doctor/weekly-report/`, `reviews/doctor-stats/?user_profile_id`,
  `analytics/me/dashboard/?start_date&end_date`; chamber-promotion interest `chamber-promotion-interest/` GET/POST.
- [x] **Earnings** — `scheduling/doctor/earnings/?from&to&chamber_id` → appointments + summary. Presets today/7d/this month/last month/custom.
  Chart (by day ≤62 days else month), ledger All / Still to collect.
- [x] **Analytics** — `analytics/me/dashboard/` KPIs, daily views, devices, locations, top queries.
- [x] **Reminders** — `scheduling/doctor/reminders/?tab=all|sent|scheduled&type&from&to&page`, holdout `…/reminders/holdout/`,
  per patient `…/reminders/patient/?phone`.
- [x] **Reviews** — `reviews/?user_profile_id&page&page_size=10` + doctor-stats. (Reply possible via `reviews/{id}/doctor-report/` — not on web.)
- [x] **Profile** (`doctor/profile`: basics, contact, privacy, mark complete; degrees/fellowships/chambers listed) — `doctor-profiles/me/`, higher-qualifications, fellowships-trainings, chamber-details; completion %.
- [ ] **Profile setup** (6 steps) — *web only for now: the app's profile screen links to it for degrees, fellowships and chambers* — `profile-completions/me/`; basic info / privacy (PATCH `doctor-profiles/me/`); education
  (`medical-colleges/`); higher qualifications (`higher-qualifications/` CRUD, lookups `higher-qualification-names/`,
  `specializations/`); fellowships (`fellowships-trainings/` CRUD); chambers (`chamber-details/` CRUD, `…/set-primary/`, lookups
  divisions/districts/cities/sub-areas/health-care-facilities); `mark_as_completed`.
- [x] **Settings** — per chamber `chambers/{id}/settings/` PATCH: online booking, new/old/other fee, returning days, interval, start time.
- [x] **Subscription** — `subscriptions/me/`, `subscriptions/packages/`, `subscriptions/payment-info/`,
  `subscriptions/purchase-requests/ {package, provider, sender_phone}`. iOS: no in-app payment (App Store rule) — status +
  "our team will call you"; Android may show the bKash/Nagad guide.
- [~] **Unverified doctor** — app shows the "Under verification" gate (from `is_verified` at sign-in); profile claims stay on the web — `profile-claims/` list/create `{profile_ids}`, `doctor-profiles/unlinked/?search`.
- [x] Account: switch twin, sign out, delete.

## Assistant (Bangla)

Tabs: **সিরিয়াল** · **ফলো-আপ** · **হিস্ট্রি** · **অ্যাকাউন্ট**.

- [x] Queue with day picker (today−1 … ahead; Add hidden on past days; read-only before yesterday), chamber picker,
  metrics, settings bar (interval, start time; booking/fees read-only), appointment sheet (as doctor, minus owner-only fields).
- [x] Follow-ups due today + Follow-up queue (book / cancel).
- [x] History — `chambers/{id}/appointments/history/` (same params).

## Patient (Bangla)

Tabs: **হোম** · **সিরিয়াল** · **হিস্ট্রি** · **প্রোফাইল**.

- [x] Home search filters — `doctor-profiles/search/` with `specialization_group_ids`, `division_id`, `district_id`,
  `city_id`+`sub_area_id` (area), `health_care_facility_id`, `rank_seed`; options from `specialization-groups/`, `divisions/`,
  `districts/?division_id`, `areas/?district_id&search`, `health-care-facilities/`.
- [x] Doctor profile + booking. Done: education timeline (`higher-qualifications/`, `fellowships-trainings/`), review
  highlights (`reviews/doctor-stats/`), reviews list (`reviews/?user_profile_id&page`), call chamber.
- [x] Appointments — `scheduling/patient/appointments/?section=upcoming|history&search&from&to&page`; next-visit card with map
  link; book follow-up (`appointments/{id}/booking-token/` → follow-up sheet); give review.
- [x] Medical history (visits, review autosave, Rx). Done: access requests (`scheduling/patient/history-access/` +
  `…/{id}/ {action: approve|decline|revoke}`), Rx delete (`reviews/appointment/{id}/prescription/{doc}/`), search/range filters.
- [x] Profile — `me/` GET/PATCH `{name_en, name_bn, email, gender, age}`; switch to doctor; links.
- [ ] Review token flows — *SMS links open the website; in-app the History tab covers reviews and follow-up booking* (`reviews/form/{token}/`) and follow-up booking token (`scheduling/follow-up/book/{token}/`) as deep links.
