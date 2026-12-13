# DoctorKemon app: content guide (buttons, actions, messages)

Status: 2026-11-29. Applies to the app and to `design/prototype-skeuomorphic.html`. Every string in the app follows this file; new screens add their strings to the tables below.

## 1. Voice

| Role | Language | Sounds like |
|---|---|---|
| Doctor | English | A calm colleague: short, specific, no jargon about the app itself |
| Assistant | Practical spoken Bangla | The desk talking: quick, plain, non-honorific about the queue ("৮ নম্বর এসেছেন") |
| Patient | Practical spoken Bangla, polite (আপনি) | A helpful chamber staff member explaining what happens next |

Practical Bangla means the words people actually say, including loanwords: সিরিয়াল, ফি, ফলো-আপ, রিভিউ, হিস্ট্রি, প্রেসক্রিপশন, নোটিফিকেশন, সেভ, কল, ম্যাপ, লগইন, কোড, নেট, আনডু. Avoid bookish words that nobody says at a chamber desk: সংরক্ষণ, নিশ্চিতকরণ, পরিবর্তন, তথ্য, প্রদান, সম্পন্ন, আনুমানিক.

## 2. Rules for buttons and actions

1. **A button finishes the sentence "I want to …".** Verb at the end in Bangla (সিরিয়াল নিন, কল দিন, ছবি তুলুন), verb first in English (Add prescription, Set follow-up). A noun alone ("চেম্বারে কল", "লক স্ক্রিনে", "History") is not a button label.
2. **Say what will happen, with the specific thing.** "আজকের সিরিয়াল নিন", not "সিরিয়াল নিশ্চিত করুন"; "১৫ নম্বর সিরিয়াল দিন", not "সিরিয়াল দিন"; "Set for Sun 13 Dec", not "Save".
3. **Status chips state a fact in full:** "ফি দিয়েছেন" / "ফি বাকি", "রিভিউ দিয়েছেন" / "রিভিউ বাকি", "ডাক্তার দেখছেন". A chip that is also a button keeps the fact as its label; the hint line above the list says what tapping does.
4. **Confirmations (snackbars) say what changed, to whom, plus Undo.** Pattern: `<who/serial> <what happened>` → "৮ নম্বর মোঃ সেলিম এসেছেন · আনডু". Past tense, no "সফলভাবে".
5. **Hints say when and why, never how the code works.** "রোগী এলে ডানে টানুন", not "ডানে টানুন: এসেছেন". No library or platform names (ML Kit, VisionKit, app store rules) in the UI.
6. **Times and counts are human.** "মোটামুটি ২৪ মিনিট লাগবে", "আপনার আগে আর ৩ জন". Bangla digits for assistant/patient, Latin for the doctor.
7. **Same action, same words, everywhere.** iOS and Android titles match (only Cancel/Close placement differs). One term per idea: সিরিয়াল (never টিকিট/নম্বর-স্লিপ), রিভিউ (never মতামত in labels), ফলো-আপ.
8. **Errors name the problem and the way out.** "নেট নেই · ২টা কাজ নেট এলে নিজেই চলে যাবে", "কোড আসেনি? ০:৪২ পর আবার চাইতে পারবেন".
9. **Product truth.** The login code is **4 digits** (backend `VerifyOTPSerializer`); never show or say 6.
10. **Length.** Buttons ≤ 3-4 words; chips ≤ 2 words; a primary button may add one short detail after "·". Test at 1.3× font size: Bangla wraps to two lines before it truncates.

## 3. String table: assistant (Bangla)

| Where | Before | After |
|---|---|---|
| Now-serving banner button | পরের জন | পরের জনকে ডাকুন |
| Fee chip, paid | ফি নেওয়া | ফি দিয়েছেন |
| Fee chip, due | ফি বাকি | ফি বাকি (kept) |
| Status chip, in with doctor | ডাক্তারের কাছে | ডাক্তার দেখছেন |
| Hint, arrived list | ফি-তে চাপ দিলে ফি নেওয়া হয়েছে বলে লেখা হবে | ফি পেলে "ফি বাকি"-তে চাপ দিন |
| Hint, not-arrived list | ডানে টানুন: এসেছেন · বামে টানুন: বাতিল | রোগী এলে ডানে টানুন · বাতিল করতে বামে |
| Swipe reveal, right | এসেছেন / আসেননি | এসেছেন / এখনো আসেননি |
| Swipe reveal, left | বাতিল | সিরিয়াল বাতিল |
| FAB / iOS + / sheet title | রোগী যোগ / রোগী যোগ করুন | রোগী যোগ করুন (both OS) |
| Add sheet hint | আগে এসে থাকলে নাম, বয়স নিজে থেকেই চলে আসবে | আগে এসে থাকলে নাম-বয়স নিজেই চলে আসবে |
| Add sheet, match | আগের রোগী: সুমি রানী | আগেও এসেছেন: সুমি রানী |
| Add sheet, label | ভিজিট | (removed in the app: the server decides new vs follow-up and the fee from past visits, so the sheet doesn't ask) |
| Add sheet, fields | (new) | ফোন নম্বর / রোগীর নাম (নাম লিখুন) / মহিলা না পুরুষ (মহিলা · পুরুষ) / বয়স (বছর) |
| Add sheet, summary | যে সিরিয়াল পাবেন | সিরিয়াল নম্বর হবে |
| Add sheet, button | সিরিয়াল দিন | ১৫ নম্বর সিরিয়াল দিন (number filled in) |
| Snack, added | সুমি রানী · সিরিয়াল ১৫ দেওয়া হয়েছে | সুমি রানীকে ১৫ নম্বর সিরিয়াল দেওয়া হলো (Latin name: Taslima Akter-কে …) |
| Snack, arrived | ৮ নম্বর মোঃ সেলিম এসেছেন | (kept) |
| Snack, moved back | ৮ নম্বর আসেননি বলে রাখা হলো | ৮ নম্বর আবার "আসেননি"-তে গেল |
| Snack, cancelled | ৮ নম্বর বাতিল হয়েছে | ৮ নম্বর সিরিয়াল বাতিল হলো |
| Snack, fee | ৮ নম্বরের ফি নেওয়া হয়েছে · ৳৮০০ / ফি বাকি রাখা হলো | ৮ নম্বর ফি দিয়েছেন · ৳৮০০ / ৮ নম্বরের ফি বাকি রইল |
| Snack action | ফিরিয়ে নিন | আনডু |
| Offline bar | অফলাইন · ২টি পরিবর্তন পাঠানো বাকি | নেট নেই · ২টা কাজ নেট এলে নিজেই চলে যাবে |
| Find, placeholder | নাম বা ফোন নম্বর | নাম বা ফোন নম্বর লিখুন |
| Account, switch | অন্য অ্যাকাউন্টে যান / একই ফোন নম্বর | অন্য অ্যাকাউন্টে যান / একই নম্বর, আবার কোড লাগবে না |
| Hint, not-arrived list (v1, no swipe yet) | (new) | রোগী এলে "এসেছেন"-এ চাপ দিন |
| Not-arrived row button (v1) | (new) | এসেছেন |
| Snack, called next | (new) | ৮ নম্বর মোঃ সেলিম-কে ডাকা হলো · আনডু |
| Empty day | (new) | এই দিনে এখনো কেউ সিরিয়াল নেননি। |
| Add sheet, booking on a non-sitting day | (new) | এই দিনে ডাক্তার সাধারণত বসেন না / তবুও এই দিনের সিরিয়াল দেবেন? / হ্যাঁ, সিরিয়াল দিন · বাতিল |
| Snack, add undone | (new) | ১৫ নম্বর সিরিয়াল বাতিল হলো |
| No chamber yet | (new) | আপনাকে এখনো কোনো চেম্বারে যুক্ত করা হয়নি। ডাক্তারকে বলুন অ্যাপ থেকে আপনাকে যুক্ত করতে। |

## 4. String table: patient (Bangla)

| Where | Before | After |
|---|---|---|
| Home search | ডাক্তার, রোগ বা হাসপাতাল | ডাক্তার, রোগ বা হাসপাতালের নাম লিখুন |
| Home section | ধানমন্ডির কাছে ডাক্তার | ধানমন্ডির আশেপাশের ডাক্তার |
| Profile, share | শেয়ার | শেয়ার করুন |
| Profile, reviews link | সব মতামত | সব রিভিউ দেখুন |
| Profile, booking fact | সিরিয়াল: অনলাইনে | সিরিয়াল: অ্যাপেই নিন |
| Profile, main button | সিরিয়াল নিন · আজ খালি আছে | সিরিয়াল নিন · আজকেরটাও পাবেন |
| Booking, date hint | শুধু যেদিন ডাক্তার বসেন সেই দিনগুলো দেখানো হচ্ছে | ডাক্তার যেদিন বসেন, শুধু সেই দিনগুলো |
| Booking, label | কী ধরনের ভিজিট | আগে দেখিয়েছেন? |
| Booking, label | রোগী | কার জন্য |
| Booking, other person | অন্য কেউ | অন্য কারো জন্য |
| Booking, fee line | ফি চেম্বারে দেবেন | এখন কিছু দিতে হবে না · ফি চেম্বারে |
| Booking, button | সিরিয়াল নিশ্চিত করুন | আজকের সিরিয়াল নিন / মঙ্গলবারের সিরিয়াল নিন (follows the chosen date) |
| Booking, close (Android) | বন্ধ | বন্ধ করুন |
| Snack, booked | সিরিয়াল নিশ্চিত হয়েছে · ১২ নম্বর | সিরিয়াল হয়ে গেছে · আপনার নম্বর ১২ |
| Ticket, ETA | আনুমানিক ২৪ মিনিট | মোটামুটি ২৪ মিনিট লাগবে |
| Ticket, your turn | এখন চলছে / আপনার পালা | আপনাকে ডাকছে / এখন আপনার পালা |
| Ticket, done | দুই সপ্তাহ পর ফলো-আপ / দিনের আগে মেসেজ পাবেন | ১৪ দিন পর আবার দেখাতে বলেছেন / আগের দিন মেসেজ পাবেন |
| Ticket, actions | ম্যাপে দেখুন / চেম্বারে কল / লক স্ক্রিনে | ম্যাপে দেখুন / চেম্বারে কল দিন / লক স্ক্রিনে রাখুন |
| Ticket, note | ডেস্কে শুধু সিরিয়াল নম্বর বলবেন। আপনার আগে আর ৩ জন থাকলে নোটিফিকেশন যাবে। | চেম্বারের ডেস্কে শুধু সিরিয়াল নম্বরটা বলবেন। আপনার আগে ৩ জন বাকি থাকলে আমরা জানিয়ে দেব। |
| Visit chips | মতামত দেওয়া / মতামত বাকি / দেওয়া হয়েছে | রিভিউ দিয়েছেন / রিভিউ বাকি |
| Review, outcome options | হ্যাঁ, ভালো / কিছুটা / না | হ্যাঁ, ভালো আছি / কিছুটা ভালো / না, ভালো হইনি |
| Review, saving | সংরক্ষণ হচ্ছে… | সেভ হচ্ছে… |
| Review, saved | সিঙ্ক হয়েছে · আলাদা করে সেভ করতে হবে না | সেভ হয়ে গেছে · আর কিছু করতে হবে না |
| Prescription hint | ছবি তুললে সাথে সাথে যুক্ত হয়ে যায় | ছবি তুললেই হিস্ট্রিতে জমা থাকবে |
| Prescription button | স্ক্যান | ছবি তুলুন |
| Snack, scanner | ডকুমেন্ট স্ক্যানার খুলবে · কিনারা নিজে থেকে কাটবে | Dropped in v1: the app uses the system camera with an optional crop box, so it must not promise automatic edge-cropping |
| Login (all) | — | **Superseded 2026-12-14:** the login screen is English for every role (Latin digits, no helper lines); strings live in `strings.ts` `login`. Rows below are history. |
| Login, terms | চালিয়ে গেলে শর্তাবলী ও প্রাইভেসি পলিসি মেনে নিচ্ছেন | কোড চাইলে আমাদের শর্ত আর প্রাইভেসি পলিসি মেনে নিচ্ছেন |
| Login, code sent | … ৬ ডিজিটের কোড পাঠানো হয়েছে | … নম্বরে ৪ ডিজিটের একটা কোড পাঠিয়েছি |
| Login, autofill | মেসেজ থেকে কোড নিজে থেকেই বসে যাবে | মেসেজ এলে কোড নিজেই বসে যাবে |
| Login, resend | কোড আসেনি? আবার পাঠান (০:৪২) | কোড আসেনি? ০:৪২ পর আবার চাইতে পারবেন |
| SMS preview | আপনার লগইন কোড ৪৮২৯১৩। কাউকে বলবেন না। | doctor কেমন লগইন কোড ৪৮২৯। কাউকে বলবেন না। |
| Live notification title | doctor.কেমন · সিরিয়াল আপডেট | doctor কেমন · আপনার সিরিয়াল |
| Lock screen actions | ম্যাপ / চেম্বারে কল | ম্যাপ দেখুন / কল দিন |
| Login, two accounts on one phone | (new) | কোন অ্যাকাউন্টে ঢুকবেন? / এই নম্বরে দুইটা অ্যাকাউন্ট আছে / রোগী হিসেবে / ডাক্তার হিসেবে |
| Login, wrong code | (new) | কোডটা মেলেনি। আবার লিখুন |
| Login, new number | (new) | নতুন অ্যাকাউন্ট খুলুন / … নম্বরে এখনো কোনো অ্যাকাউন্ট নেই। আপনি কে? / আমি রোগী · সিরিয়াল নেব, ডাক্তার খুঁজব / আমি ডাক্তার · চেম্বার আর রোগী সামলাব / অ্যাসিস্ট্যান্ট? "আমি রোগী" বেছে নিন… Replaces "register on the website": both roles sign up in the app, same fields as the web modal |
| Login, sign-up details | (web modal) | Patient: আপনার নাম দিন / নাম. Doctor: আপনার পরিচয় দিন / নাম (ইংরেজিতে) / নাম (বাংলায়) / বিএমডিসি নম্বর / ইমেইল (না দিলেও চলবে). Consents, unticked by default: যা লিখেছি সব সঠিক / শর্ত আর প্রাইভেসি পলিসি মেনে নিচ্ছি. Asked before the code is sent |
| Login, code timers | (new) | কোডটা আর ১:৫৮ চলবে / কোডের সময় শেষ। নতুন কোড চান / আজ আর ২ বার কোড চাইতে পারবেন (shown at ৩ or fewer). Times come from the server's expires_in / resend_after, never a fixed number |
| Login, code still live | (new) | … নম্বরে একটু আগেই কোড পাঠানো হয়েছে। সেটাই লিখুন (server cooldown; the app goes to the code screen instead of showing an error) |
| Login, errors | (raw server English) | আজ অনেকবার কোড চাওয়া হয়েছে। কাল আবার চেষ্টা করুন / কোড পাঠানো যায়নি। একটু পরে আবার চেষ্টা করুন / এই বিএমডিসি নম্বরে আগেই অ্যাকাউন্ট খোলা হয়েছে / সার্ভারে সমস্যা হচ্ছে। একটু পরে আবার চেষ্টা করুন |
| Ticket, queue not started | (new) | ডাক্তার এখনো শুরু করেননি |
| Ticket, ETA | (prototype) | Not shown in v1: the API has no per-patient time, so no minutes are invented |
| Visits, review form | (web labels) | চেম্বারের অভিজ্ঞতা কেমন ছিল? (১–১০) / অন্যদের এই ডাক্তার রেকমেন্ড করবেন? হ্যাঁ / না / ডাক্তারের চিকিৎসায় উপকার পেয়েছেন? হ্যাঁ, সুস্থ হয়েছি / না, এখনো হইনি / (if not) ওষুধ ও পরামর্শ ঠিকমতো মেনে চলেছেন? হ্যাঁ / না / আংশিক. Same wording as the web form. Outcome has two answers, not three. Symptoms are not asked in the app yet |
| Visits, autosave | (new) | সেভ হচ্ছে… / সেভ হয়ে গেছে · আর কিছু করতে হবে না / সেভ হয়নি। নেট দেখে আবার চাপুন |
| Visits, prescription | (new) | প্রেসক্রিপশনের ছবি দিন / ছবি তুলুন / গ্যালারি থেকে নিন / ডাক্তারের (badge on the doctor's own Rx) |
| Visits, follow-up | (new) | রবিবার ১৩ ডিসেম্বর আবার দেখাতে বলেছেন / ফলো-আপের সিরিয়াল নিন |
| Follow-up sheet | (new) | ডাক্তার রবিবার ১৩ ডিসেম্বর আসতে বলেছেন / দিন পার হয়ে গেলে: ডাক্তারের দেওয়া দিন পার হয়ে গেছে। নিচের যেকোনো দিন বেছে নিন। |
| Account | (new) | রোগীর / ডাক্তারের অ্যাকাউন্টে যান · একই ফোন নম্বর, নতুন কোড লাগবে না / লগআউট করুন / অ্যাকাউন্ট মুছে দিন |
| Account, delete confirm | (new) | অ্যাকাউন্ট মুছে দেবেন? অ্যাকাউন্ট সাথে সাথে বন্ধ হয়ে যাবে, আর আপনার তথ্য আমরা মুছে দেব। আগের সিরিয়ালগুলো চেম্বারের খাতায় থেকে যাবে। |

## 5. String table: doctor (English)

| Where | Before | After |
|---|---|---|
| Now card actions | History / Prescription / Follow-up | History / Add Rx / Follow-up (three keys share one row, so the short form) |
| Waiting section hint | Swipe or long-press a row | Tap a patient for history |
| Next button, nobody waiting | Finish this patient | Done with Nusrat Jahan (name filled in) |
| Snack, scanner | Opens the document scanner (ML Kit / VisionKit) | Dropped: no auto edge-crop in v1. After upload: Prescription added · Rokeya Begum |
| Account, delete | Delete account / Required by both app stores | Delete account? / Your account is switched off right away and we remove your data. Your past serials stay with the chambers that booked them. |
| Insights link | Details | See details |
| Snack, called next | (new) | Called #4 · Kamal Hossain · Undo |
| Empty day | (new) | No one has booked for this day yet. |
| Follow-up sheet | (new) | Come back after: 7 days / 14 days / 1 month / 3 months · Next sitting at this chamber · Set for Sun 13 Dec · The patient gets a reminder SMS the day before. |
| Snack, follow-up | (new) | Follow-up for Rokeya Begum · Sun 13 Dec |
| Patient history | (new) | First visit. Nothing on file yet. / Visits with other doctors stay hidden until the patient shares them. |
| Account, switch | (new) | Switch to patient account · Same phone number, no new code needed |

## 6. Strings for the ported web features (2026-12-14)

- Shared desk (doctor English / assistant Bangla): `src/i18n/desk.ts` — day picker, metrics, appointment sheet, follow-ups, history, chamber settings.
- Doctor-only screens (tabs, insights, earnings, reminders, reviews, profile views, profile, plan): `src/i18n/doctorApp.ts`.
- Add-patient sheet in English for the doctor: `strings.ts` `addPatientEn` (same keys as `assistant.add`).
- Patient tabs added inline Bangla (appointments, profile, filters, access requests). Banned words stay banned (তথ্য, সংরক্ষণ, প্রদান, সম্পন্ন).
