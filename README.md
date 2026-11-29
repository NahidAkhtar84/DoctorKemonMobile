# DoctorKemon app (Android + iOS)

One role-aware Expo app: doctor (English), assistant and patient (Bangla). Design: `design/prototype-skeuomorphic.html`; product and plan: `PRODUCT.md`, `docs/MOBILE_APP_PLAN.md`; every string: `docs/CONTENT_GUIDE.md`.

## Run

```bash
npm install
cp .env.example .env.local   # EXPO_PUBLIC_API_URL, default http://localhost:8055
npx expo start               # press a / i / w
```

The local backend (`doctor-kemon-backend`, docker on :8055) must be up. With SMS turned off in Constance the login code is `0000`; demo accounts use their fixed demo code.

Checks before calling anything done:

```bash
npx tsc --noEmit
npx expo lint
```

Use `npx expo install <pkg>` for native packages. If npm refuses with `EALLOWSCRIPTS`, install that package with plain `npm install` (a global `allow-scripts` setting clashes with expo's installer).

## Layout

- `src/app/`: routes. `login`, `account`, `doctor/` (+ `patient` history), `assistant/`, `patient/` (+ `ticket/[id]`, `doctor/[id]`, `visits`). The root layout guards each group by the signed-in role.
- `src/api/`: fetch client (bearer + single-flight refresh, JSON or FormData), auth, scheduling, doctors, reviews/visits.
- `src/native/`: push registration + deep links, Android pinned serial notification, prescription photo (camera → 1600px JPEG → upload).
- `src/components/`: sheets (add patient, booking, patient follow-up, doctor set follow-up), date chips.
- `src/state/`: session (tokens in SecureStore), shared queue hook (optimistic PATCH, call-next + undo).
- `src/ui/`: skeuomorphic kit: `Text` (role fonts), `Lockup`, `Card`, `Key`, `Chip`, `TokenBoard` (LED now-serving), `Slip` (paper serial slip), headers, snackbar.
- `src/theme/`: light/dark tokens ported from the prototype.
- `src/i18n/`: strings per role, Bangla digits and dates.

## Before push works on a phone

- Run `eas init` so `app.json` gets `extra.eas.projectId`; without it the app quietly skips push registration.
- Push needs a dev build or store build (`eas build --profile development`), not Expo Go.
- Backend migrations `scheduling 0011`, `notifications 0006`, `users 0010` must be applied on the server.

## Not built yet

iOS Live Activity (needs a native widget extension), swipe actions on queue rows, review symptoms, insights, offline outbox, the doctor's history-access request button (web has it).
