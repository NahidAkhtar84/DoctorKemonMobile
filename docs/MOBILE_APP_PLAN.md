# DoctorKemon mobile app: UX design + Android/iOS build plan

Status: proposal, 2026-11-29. Nothing built yet. Interactive prototype: **[`design/prototype-skeuomorphic.html`](../design/prototype-skeuomorphic.html)** (chosen direction, open in any browser); the earlier flat version stays at [`design/prototype.html`](../design/prototype.html) for reference. All button, action and message copy follows [`CONTENT_GUIDE.md`](CONTENT_GUIDE.md).

Decisions already made: **one role-aware app** for doctor, assistant and patient; **React Native + Expo**; this round delivers the plan and a clickable design.

---

## 1. The design idea in one line

**The serial number is the product.** On the web, DoctorKemon is a booking site with a dashboard. On a phone, every role is really watching one moving thing: *which serial is being seen now*. The doctor moves it, the assistant feeds it, the patient waits on it. The app is built around that one live number, so each role gets one screen that is obviously "the" screen, and one thumb button that moves the day forward.

| Role | Home screen | The one thumb action | What it replaces |
|---|---|---|---|
| Doctor (English) | **Today**: "Now seeing #7" with the patient's history one tap away | **Next patient** (marks current as consulted, calls the next arrived serial) | Web queue page + shouting the next name |
| Assistant (Bangla) | **আজকের সিরিয়াল**: the day's list split into এসেছেন / আসেননি | **+ রোগী যোগ** (walk-in in under 10 seconds) and swipe-to-check-in | Paper register + web desk page |
| Patient (Bangla) | **আমার সিরিয়াল**: a ticket with the serial set large and a live "আপনার আগে আর ৩ জন" | **সিরিয়াল নিন** / one-tap follow-up rebook | Calling the chamber to ask "কত নম্বর চলছে?" |

The live "now serving" number also leaves the app: an iOS Live Activity / Android ongoing notification shows the patient their place on the lock screen, and the doctor's current serial on theirs. This is the feature no booking calendar or paper diary can copy, and it is why a patient would install the app at all.

---

## 2. Visual system (extends the web's "Calm Clinic Desk")

The brand is settled (PRODUCT.md: refine, don't replace). The app translates it to native rather than porting the website:

- **Colour**: Clinic Sky `#0ea5e9` / Sky Deep `#0284c7` is the single tint for actions and selection. **One Green Rule** kept: emerald only for confirmed states (arrived, paid, consulted, verified doctor, review done). Amber = waiting on someone, rose = error/cancelled. Everything else is neutral. Implemented as semantic roles (`tint`, `onTint`, `surface`, `surfaceRaised`, `label`, `secondaryLabel`, `separator`, `confirmed`, `pending`, `danger`) with a full **dark scheme**, so it maps onto Material 3 colour roles on Android and system-style semantics on iOS.
- **Type**: the brand faces, bundled with `expo-font` on both OS: **Outfit** (the wordmark's face) for titles, serial numbers and big figures; **Geist** (the website's UI face) for everything else; **Noto Sans Bengali** (variable) for every Bangla glyph, the same face as the logo's "কেমন". Structure stays native per OS; the type is what makes it recognisably DoctorKemon. Bangla gets +15% line height and never negative tracking. All sizes follow system font scale (Dynamic Type / sp). Serial numbers use tabular figures at display size; Bangla digits for patient/assistant, Latin digits for the doctor.
- **Material (chosen: skeuomorphic, 2026-11-29)**: the chamber made of real things, lit from above. Waiting serials are raised enamel tokens that press flat once seen; "Now seeing" (doctor) and "এখন চলছে" (assistant) are a lit token board: dark glass in a metal bezel, sky LED digits behind a dot-matrix screen, a glare across the glass, and an LED flicker when the serial changes (off under Reduce Motion); the patient's serial is a slip torn off the chamber's serial pad (warm paper, zigzag torn foot, the brand star blind-embossed into the corner, the serial stamped by a numbering machine in blue-black ink inside a rounded frame, set slightly askew), and the home-screen strip is the torn-off stub of the same slip; a doctor's profile opens on a quiet chamber signboard (muted sky enamel with a faint reflection, the name lifted just off the panel with a small verified seal beside it, specialties as translucent plates, a slim aluminium edge; no badges or logo emblems on it); primary actions are physical keys that sink when pressed; inputs and progress tracks are recessed wells; selected options sit pushed in; dividers are engraved grooves; tab bars are a light-metal rail. Implemented with layered gradients and inner/outer shadows only (no textures, no images), so it stays cheap on low-end Android; in React Native via `expo-linear-gradient` + the New Architecture's `boxShadow` (inset supported). Colour roles are unchanged.
- **Shape**: 12-16 pt radius on cards and sheets, full pills only for chips and status badges, hairline separators. One elevation at rest; sheets and the bottom action bar are the only things that float.
- **Logo**: the star + medical-plus mark (same geometry as the web `LogoIcon`) leads the app bar on each role's home tab; the patient home and login show the full "doctor কেমন" lockup; the app icon is the mark on a white tile.
- **Icons**: one stroke icon family (Lucide, already used on the web) at 1.75 stroke, 24 pt.
- **Motion**: purposeful, physical, never decorative. Springs instead of fixed curves; routine feedback 120-250 ms, navigation 300-500 ms, one authored moment per role. Full spec in §4.1. Everything respects Reduce Motion / Remove animations.

### Native per OS (adaptive, one codebase)

| | Android | iOS |
|---|---|---|
| Top-level nav | Material 3 navigation bar, pill indicator | Tab bar, filled SF-style glyph on selected |
| Screen title | Top app bar (centered on home, small on detail) | Large title collapsing on scroll |
| Primary action | FAB (one per screen) | Prominent button in the bottom action area / nav bar `+` |
| Back | System + predictive Back gesture | Edge-swipe back, `‹ Back` chevron |
| Transient feedback | Snackbar with Undo | Inline banner/HUD with Undo |
| Choosers | Bottom sheet, Material chips | Sheet with grabber, segmented control |
| Dynamic colour | Off by default (brand sky matters for trust), opt-in later | n/a |

The prototype has an **Android / iOS** switch so both renditions can be reviewed side by side.

---

## 3. Information architecture

Login is **phone + OTP** (`+880` fixed prefix, OTP auto-filled via Android SMS Retriever / iOS one-time-code, no typing). After verify, `GET /me` decides the role and the app mounts that role's tab set. A phone with both a doctor and a patient account gets **Switch to patient / doctor account** in the account screen (uses the existing `switch-account/` endpoint).

### Doctor (English) — 5 tabs
1. **Today** — chamber + date switcher in the title, Now-seeing card, *Next patient*, queue grouped Arrived / Booked / Done, day strip (booked · arrived · consulted · collected). Tap a row → patient sheet (history timeline, previous prescriptions, "Set follow-up", "Add prescription").
2. **Patients** — search + recent; patient detail with List/Tree history (same as web).
3. **Follow-ups** — due this week, came back, still to reach; call / send reminder.
4. **Insights** — the dashboard: greeting sentence from real counts, return rate, outcomes, earnings, weekly report. Every number drills down (same rule as web).
5. **Account** — profile, chambers & fees, assistants, reminders, subscription status, switch account, sign out, delete account.

### Assistant (Bangla) — 3 tabs
1. **সিরিয়াল** — chamber/date title, now-serving banner, list with swipe right = এসেছেন, swipe left = বাতিল, fee chip toggles ফি বাকি → ফি নেওয়া হয়েছে. FAB **রোগী যোগ** opens a sheet: phone (+880) → existing patient autofill (name, gender, age) → serial assigned → done.
2. **খুঁজুন** — patient lookup by phone/name.
3. **অ্যাকাউন্ট**.

### Patient (Bangla) — 4 tabs
1. **হোম** — "আপনার ডাক্তার কেমন?" search, specialty chips, nearby/recent doctors as list rows (not a card grid), each with verified seal, fee and today's sitting.
2. **সিরিয়াল** — the next-visit ticket (big serial, live position, chamber address → maps, call chamber), later visits, past visits by month with review status.
3. **হিস্ট্রি** — medical history: visits, prescriptions (native document scanner), the two-stage review answered with taps that save instantly (same as web).
4. **প্রোফাইল** — name, gender, age, notifications, language note, switch account, delete account.

Doctor profile → **সিরিয়াল নিন** opens a sheet: chamber, date chips for sitting days only, time window, fee, confirm. Confirmation lands directly on the ticket.

---

## 4. Signature UX details (what makes it the best in class)

1. **Live serial everywhere.** Ticket screen, lock-screen Live Activity (iOS) / ongoing notification (Android), and a home-screen widget later. Push at "আপনার আগে আর ৩ জন" and "এখন আপনার পালা".
2. **One-handed queue.** Every queue action is in the bottom third: Next patient, swipe check-in, FAB add. Long-press a row for the full action menu.
3. **Undo instead of confirm.** Marking arrived/consulted/paid never asks "are you sure"; it shows a 5-second Undo snackbar. Only cancelling a booking and deleting data confirm.
4. **Offline-tolerant writes.** Queue actions apply instantly and sync through an outbox; a quiet "অফলাইন · ২টি পরিবর্তন পাঠানো বাকি" bar shows when the network drops. Reads come from a persisted cache, so the queue opens instantly in a chamber with bad signal.
5. **Push replaces paid SMS where possible.** Follow-up reminders go by push when the patient has the app and opened it in the last 60 days; SMS remains the fallback. The rebook link opens the app straight on the one-tap confirm.
6. **Document camera for prescriptions.** ML Kit Document Scanner (Android) / VisionKit (iOS): auto edge detection, multi-page, crops and flattens. Big upgrade over the web camera.
7. **Deep links.** `doctorkemon.com/follow-up/<token>`, `/review/visit/<token>`, `/review/followup/<token>`, `/doctor/profile/<slug>` open the app (Android App Links + iOS Universal Links), the website otherwise.
8. **Haptics with meaning**: light tick on serial advance, success on booking confirmed, warning on error. Never on scroll or decoration.
9. **Skeletons, not spinners**, sized like the real rows; empty states explain what will appear ("আজ এখনো কেউ সিরিয়াল নেয়নি — রোগী যোগ করুন").

---

### 4.1 Motion spec (built in `design/prototype.html`, ported to Reanimated)

| Moment | What moves | Why | React Native implementation |
|---|---|---|---|
| **Next patient** (doctor) | The called patient's serial badge flies from the Waiting row into the Now card; the rest of the queue slides up; counters roll like an odometer; the arrow in the button "advances"; Undo plays it backwards | Shows *who* moved *where*: the doctor never re-reads the list | Shared element via `Animated.View` + `measure()`, `LinearTransition.springify()` on rows, per-digit `withSpring` translateY |
| **Live serial** (patient) | Now-serving and "people ahead" digits roll; a light sheen crosses the ticket; the track fills | The waiting patient sees progress without reading | Odometer component with `entering/exiting` per digit, `withTiming` on the sheen |
| **Dynamic Island / heads-up** | iOS: the island expands into a Live Activity (serial, now-serving, ahead count) then collapses; Android: a heads-up notification drops in | The serial reaches the patient wherever they are, which SMS cannot do | ActivityKit Live Activity (`expo-apple-targets`), Android ongoing notification with `setOnlyAlertOnce` |
| **Serial booked** | The ticket "prints" top-down, then an emerald **নিশ্চিত** stamp lands (One Green Rule: confirmed only) | Booking feels final and trustworthy | `clip` reveal via `entering` keyframe, stamp `withSpring` scale/rotate, success haptic |
| **Home strip → ticket** | The serial morphs from the home strip into the ticket | Continuity: same object, bigger view | Shared transition between tabs (Reanimated shared element) |
| **Navigation** | iOS: push with parallax and edge shadow, sheets push the page back onto black; Android: M3 shared-axis X for push, fade-through for tabs, indicator pill expands, predictive back | Each OS feels native | Native stack (`react-native-screens`) gives both; tab fade-through via `Animated` on focus |
| **Touch** | Android: M3 ripple that survives the re-render; iOS: spring press-scale on cards, chips, keypad | Every tap is acknowledged under 100 ms | `android_ripple` on `Pressable`; `useAnimatedStyle` scale on press-in |
| **Swipe rows** (assistant) | Rubber-band past the threshold, the icon swells and a haptic ticks when the action is armed, spring back on cancel | The gesture tells you before you commit | Gesture Handler `Swipeable` with `friction`, `onSwipeableWillOpen` haptic |
| **Sheets, snackbars, lock screen** | Spring in, accelerate out, drag a sheet down to dismiss | Exits explain where things went | `@gorhom/bottom-sheet`, `FadeOut`/`SlideOutDown` layout animations |

Rules: animate transform and opacity only (low-end Android baseline); no looping motion except the live dot and the "your turn" ring; with Reduce Motion every movement becomes a short crossfade and feedback (colour, haptics) stays.

## 5. Technical architecture

```
doctor-kemon-mobile/            Expo app (this folder)
  app/                          Expo Router: (auth)/, (doctor)/, (assistant)/, (patient)/ route groups
  src/api/                      typed client for the Django API (bearer JWT, refresh, retry)
  src/state/                    TanStack Query + persisted cache (MMKV), outbox for offline writes
  src/ui/                       design tokens + adaptive components (Button, ListRow, Sheet, TabBar, Snackbar…)
  src/i18n/                     en (doctor) + bn (assistant, patient) strings, Bangla digit/date helpers
  src/native/                   push, deep links, document scanner, live activity bridge
```

| Concern | Choice |
|---|---|
| Framework | Expo (current SDK, New Architecture, Hermes), TypeScript strict, Expo Router |
| Data | TanStack Query, persisted to MMKV; Zustand only for session/role |
| Auth | Existing `send-otp/` → `verify-otp/` → `access` + `refresh` (SimpleJWT). Tokens in `expo-secure-store` (Keychain / Keystore). Auto-refresh on 401 via `refresh-token/`, one retry |
| Lists | FlashList (fast on low-end Android) |
| Animation / gestures | Reanimated + Gesture Handler (swipe rows, serial flip, sheets) |
| Push | `expo-notifications` with FCM (Android) + APNs (iOS) |
| Camera | `react-native-document-scanner-plugin` (ML Kit / VisionKit), fallback `expo-image-picker` |
| Live Activity | Expo config plugin + small Swift widget extension (iOS 16.1+); Android ongoing notification with progress |
| Monitoring | Sentry (crashes + performance), Expo Insights |
| Builds & release | EAS Build (AAB + IPA), EAS Submit to Play / App Store, EAS Update for JS-only hotfixes (channel per environment) |
| Shared code with web | Copy `lib/phone.ts` and the API types first; move to a shared `packages/` folder only if drift appears |

### Backend changes needed (Django)

1. **Device registration**: `Device(user, platform, push_token, app_version, last_seen)` + `POST /v1/devices/`, `DELETE` on logout.
2. **Push dispatch**: a channel in the notifications app next to SMS; reminder sender picks push or SMS per patient. Uses FCM HTTP v1 + APNs (or Expo Push Service to start).
3. **Live queue**: `GET /scheduling/chambers/<id>/now-serving/` (current serial, arrived count, my position) + push on change. Start with 20-second polling while the ticket screen is open; add SSE/WebSocket only if needed.
4. **Token hygiene for mobile**: enable `ROTATE_REFRESH_TOKENS` + blacklist for mobile clients, shorten access lifetime (currently 30 days) to ~1 hour now that refresh works.
5. **OTP abuse protection without the web captcha**: Play Integrity / App Attest token on `send-otp/` from the app, existing rate limits kept.
6. **Account deletion endpoint** (required by both stores) with the phone-based anti-self-dealing records preserved as needed.
7. **Minimum version check**: `GET /v1/meta` returns `min_app_version`; the app shows a blocking update screen below it.
8. **Deep-link association files** served by Next.js: `/.well-known/assetlinks.json` and `/.well-known/apple-app-site-association`.

---

## 6. Store and policy risks (decide before building)

- **Subscriptions on iOS.** Apple requires In-App Purchase for digital services sold in the app. The doctor plan (bKash/Nagad + agent call) must **not** have a buy button or payment link inside the iOS app; show plan status and "our team will call you" only. Android has more room, but keeping both the same is simpler. **Needs your decision.**
- **Health data.** Both stores ask for health-data disclosures (prescriptions, symptoms, outcomes). Needs a privacy policy section for the app, Play Data safety form and App Store privacy labels.
- **Accounts**: Apple and Google both require in-app account deletion. Apple review needs a working demo login: use a seeded demo doctor + patient with a fixed review OTP that only works for those numbers.
- **Developer accounts**: Google Play (one-time fee, organisation account needs D-U-N-S) and Apple Developer Program (yearly). An organisation account shows "DoctorKemon" as the seller instead of a personal name. **Needs your decision.**

---

## 7. Delivery plan (estimates for one full-stack developer, to be refined)

| Phase | Scope | Est. |
|---|---|---|
| 0. Foundations | Expo project, tokens + adaptive components, i18n, API client, OTP login with autofill, role routing, Sentry, EAS dev builds on real devices; backend: devices, token rotation, min version, deep-link files | 2 wks |
| 1. Patient | Home search, doctor profile, booking sheet, serial ticket (polling), appointments, medical history + reviews, prescriptions scanner, push follow-up reminders + rebook deep link, account deletion | 3 wks |
| 2. Assistant | Queue with swipe check-in, fee toggle, add-patient sheet with autofill, offline outbox, Undo snackbars | 1.5 wks |
| 3. Doctor | Today queue + Next patient, patient sheet with history, follow-ups, insights (dashboard), account/chambers/assistants | 2.5 wks |
| 4. Live + launch | Now-serving push, Live Activity / ongoing notification, store listings (Bangla + English screenshots), privacy forms, closed testing (Play internal track, TestFlight) with 3-5 real chambers | 2 wks |

**Release order:** Android first (most users, faster review) as a closed test with partner chambers, then iOS TestFlight, then both stores public.

### Performance budgets (checked on a low-end Android, e.g. 2-3 GB RAM device)
- Cold start to usable queue < 2.5 s; Android download < 25 MB.
- Scroll at 60 fps with 100 queue rows; no image over 200 KB in lists.
- Every queue action reflects on screen in < 100 ms (optimistic), syncs when network returns.

### Verification
- Unit tests for API client, outbox, Bangla date/digit helpers; component tests for the queue row states.
- Maestro end-to-end flows: login → book → ticket; assistant add patient → check-in; doctor next patient.
- Screenshot pass per OS in light/dark and at 1.3x font scale (Bangla clipping check) before each store submission.

---

## 8. Open decisions for you

1. iOS subscription handling: hide purchase entirely in the app (recommended) or sell through Apple IAP.
2. Developer accounts under a company (needs D-U-N-S) or personal name.
3. Is Live Activity / lock-screen serial in v1, or v1.1 after launch?
4. Do agents/staff need anything in the app, or stay web-only (assumed web-only)?
