# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

One React Native (Expo) codebase shipped to Android and iOS. Brand (sky tint, One Green Rule, Bangla typography) is shared; structure follows each OS: Material 3 navigation bar, top app bar, FAB, predictive Back and snackbars on Android; tab bar, large titles, sheets, edge-swipe back and SF Symbols-style icons on iOS.

## Stack

React Native + Expo (chosen by the user, 2026-11-29). Expo Router, TypeScript, EAS Build/Submit/Update. Talks to the existing Django REST API directly with SimpleJWT bearer tokens (no Next.js BFF in the path).

## Users

The same three roles as the web product (see `../doctor-kemon-web/PRODUCT.md`), in **one role-aware app**:

- **Doctor** (English UI): runs today's queue from the phone in the chamber, checks follow-ups and practice numbers between patients.
- **Assistant** (practical Bangla UI): works the chamber desk on a phone: books walk-ins, checks patients in, marks fees, calls the next serial.
- **Patient** (practical Bangla UI): finds a doctor, takes a serial, waits for their turn, rebooks follow-ups, answers the two-stage review, keeps prescriptions.

One phone may hold a doctor and a patient account ((phone, role) is unique); the app supports switching between them.

## Product Purpose

Put the practice in the pocket of everyone in the chamber. The app must make the follow-up loop close faster and cheaper than SMS alone (push + one-tap rebook), make the queue visible to the waiting patient, and let a doctor or assistant run the day one-handed.

## Positioning

Inherited from the web product: the follow-up loop closes itself, outcomes are verified not claimed, the doctor gets a numbers-based read of the practice. The app adds what the web cannot: a live serial ticket on the patient's lock screen, push reminders that replace paid SMS where the app is installed, and a native document camera for prescriptions.

## Operating Context

- Chambers are busy, noisy rooms; the doctor's and assistant's phone is used one-handed between patients, often on patchy mobile data.
- Patients wait in a chamber lobby or at home for their serial; the serial number is what they say at the desk.
- SMS remains the fallback channel for patients without the app; every SMS link (follow-up booking, review) must open the app when installed.
- Subscription purchase stays the manual bKash/Nagad flow with a human callback.

## Capabilities and Constraints

- Everything the web roles can do today, minus admin/agent tooling (those stay web-only).
- Subscription purchase is **not** sold inside the iOS app (App Store rule 3.1.1 risk); plan status is shown, buying happens via the agent call / web. Open decision for Android.
- Store requirements: in-app account deletion, privacy labels / Data safety form, health-data disclosures.
- Undecided: Live Activities / widgets scope for v1, tablet layouts (phones first).

## Brand Commitments

- Name **DoctorKemon** / **doctor.কেমন**; refine the incumbent sky + emerald identity, do not replace it (inherits `../doctor-kemon-web/DESIGN.md`).
- Doctor names always carry a language-matched prefix (ডাঃ / Dr.).
- Language follows role: doctor English, assistant and patient practical spoken Bangla with natural loanwords (সিরিয়াল, রিভিউ, হিস্ট্রি).

## Evidence on Hand

- Real API data and demo doctor profiles (`DoctorKemon_Demo_Accounts.xlsx`) are usable for screenshots. No store reviews, press or external testimonials exist; do not invent them.

## Product Principles

1. Low-end Android and patchy data are the baseline: small download, fast cold start, offline-tolerant queue actions.
2. One thumb, one primary action per screen: the next thing to do is always within reach.
3. The serial number is the hero of every patient screen.
4. Never show a screen or number the product does not actually have.
5. Native on each OS: an Android user and an iPhone user should each feel the app was made for their phone.

## Accessibility & Inclusion

Must respect system font size (sp / Dynamic Type) including for Bangla, dark mode, reduce-motion, 48dp / 44pt touch targets, and TalkBack/VoiceOver labels in the role's language.
