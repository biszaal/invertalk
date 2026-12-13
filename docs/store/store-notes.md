# Invertalk — store submission notes

Prepared 2026-11-25 from the shipped code (branch `mvp`). Submission is a manual step for Bishal. Re-check every answer against the build you actually upload.

## Blockers before any submit

- [x] **Privacy policy URL.** Live at https://www.biszaaltech.com/games/invertalk/privacy (source: `src/pages/InvertalkPrivacy.tsx` in the biszaal-tech-website repo). Set in `src/config.ts`; same URL in both listings. It states US processing and 1-year retention (PostHog Cloud US, free plan) — update it if that changes.
- [ ] **PostHog key.** Add `EXPO_PUBLIC_POSTHOG_KEY` to EAS (`eas env:create --name EXPO_PUBLIC_POSTHOG_KEY --environment preview --environment production`). Without it, the app sends no analytics; the answers below then overstate collection (allowed, but not ideal).
- [ ] **PostHog project settings:** turn on *Discard client IP data*, and leave session replay off at project level too. The app already disables GeoIP lookups.
- [x] **Dev audio screen removed** after QA (Checkpoint 5 passed). The launch sweep still deletes any `dev` temp files left by earlier QA builds.
- [x] **EAS project link.** `extra.eas.projectId` is in `app.json` (from `eas init`).
- [x] **App icon and splash.** The Invertalk "Two i's" mark (`docs/brand/`), with light and dark splash screens; template Expo art removed.
- [x] **Xcode image.** All iOS profiles pin `macos-tahoe-26.6-xcode-27.2`.
- [ ] **Published privacy policy.** Add the Settings opt-out sentence in `docs/legal/privacy-policy.md` to the live page before submit. Do not change the legal name. Section 4 should stop saying a decline is collected.
- [ ] **Starter phrases** confirmed (or swapped) — `src/game/phrases.ts`.
- [ ] **Store listing.** Copy and URLs ready in `docs/store/listing.md` (support URL https://www.biszaaltech.com/games/invertalk). Still to make: screenshots from a preview build, and the Google Play feature graphic.

## Microphone usage string (iOS `NSMicrophoneUsageDescription`)

> $(PRODUCT_NAME) records your voice on this device so you can play a phrase backwards and hear a friend's imitation. Recordings stay on your phone and are deleted after the game.

Android requests `RECORD_AUDIO` with an in-app consent screen before the first prompt.

## What the app actually does with data

| Data | Behaviour |
| --- | --- |
| Voice audio | Recorded, reversed and played **on the device only**. Never uploaded. Temp files live in the app cache and are deleted when a game ends, on retry/new phrase, and at every launch. Leaves the device only if the user shares a reveal through the system share sheet. |
| Phrase text | Never sent anywhere. Not in analytics, logs, share caption or crash reports. |
| Analytics (PostHog, when a key is set and the person has agreed) | The client is not created until they agree, and "Not now" sends nothing, including the decline. 12 allowlisted event names: consent shown / accepted / declined (only `consent_accepted` is captured), challenge started (preset id or "custom"), permission result, recording completed (duration, sample rate, channels, encoding), interruptions, reversal timing, challenge finished, share opened/closed, app errors (opaque code + screen name). Plus PostHog's default app/device properties (app version, OS, device model, locale, timezone); **device name is blanked**. A random anonymous ID; no accounts, no identify, no person profiles, no GeoIP, no session replay, no autocapture. Settings → Anonymous usage stats turns capture off immediately and remembers the choice. |
| Account / contact info | None. |
| Location | None. |

## App Store Connect — App Privacy

- **Audio Data:** not collected (on-device processing only).
- **Usage Data → Product Interaction:** collected; not linked to the user; not used for tracking; purpose: Analytics.
- **Diagnostics → Crash Data / Other Diagnostic Data:** collected (opaque JS error codes); not linked; not tracking; purpose: App Functionality / Analytics.
- **Identifiers → Device ID:** judgement call. PostHog stores a random, app-generated anonymous ID. Declaring it (not linked, not tracking, Analytics) is the conservative answer.
- Everything else: not collected. **Tracking: No.**
- Export compliance: `ITSAppUsesNonExemptEncryption = false` (HTTPS only).

## Google Play — Data safety

- **Data collected:** App activity → App interactions; App info and performance → Crash logs and Diagnostics; Device or other IDs (anonymous analytics ID). Purpose: Analytics. Processed ephemerally: no. Optional: collection starts only after the recording notice is agreed, and Settings → Anonymous usage stats turns it off. Declining the notice sends nothing.
- **Audio:** not collected (processed on device only).
- **Data shared with third parties:** No (PostHog acts as a service provider).
- **Encrypted in transit:** Yes.
- **Deletion request:** no account; data is anonymous. State this honestly in the form.
- **Permissions in the manifest:** INTERNET, VIBRATE, RECORD_AUDIO, MODIFY_AUDIO_SETTINGS only (storage and overlay permissions blocked; no foreground services).

## Age ratings

- **Apple:** no violence, mature themes, gambling, web browsing or user-to-user communication in the app. Custom phrases stay on the device; sharing goes through the OS sheet. Expected 4+; answer the questionnaire honestly.
- **Play / IARC:** same facts. The app does not let users talk to each other in-app; the OS share sheet is outside the app. Answer "users can share content" according to IARC's wording at the time.

## App Review notes (paste)

> Two players, one phone. Player 1 picks or types a short phrase and records it; the app plays it backwards. Player 2 listens and imitates the backwards sound; the app reverses that imitation so it plays forwards — the reveal. Audio never leaves the device unless the user taps Share. No account needed. A recording consent screen appears before the first recording.
