# Invertalk — store submission notes

Prepared 2026-11-25 from the shipped code (branch `mvp`); updated 2026-12-19. Submission is a manual step for Bishal. Re-check every answer against the build you actually upload.

## Blockers before any submit

- [x] **Privacy policy URL.** Live at https://www.biszaaltech.com/games/invertalk/privacy (source: `src/pages/InvertalkPrivacy.tsx` in the biszaal-tech-website repo). Set in `src/config.ts`; same URL in both listings. It states EU processing and 1-year retention (PostHog Cloud EU, free plan); last updated 19 December 2026. Update it if that changes.
- [x] **PostHog key.** `EXPO_PUBLIC_POSTHOG_KEY` (Sensitive) and `EXPO_PUBLIC_POSTHOG_HOST=https://eu.i.posthog.com` are set in EAS for preview and production. The project is in PostHog's EU region: without the host variable the app falls back to the US host, which rejects this key, and no analytics arrive.
- [ ] **PostHog project settings:** *Discard client IP data* was reported on (14 Dec); confirm it, and that session replay is off at project level, in PostHog → Project settings. The app already disables GeoIP lookups.
- [x] **Dev audio screen removed** after QA (Checkpoint 5 passed). The launch sweep still deletes any `dev` temp files left by earlier QA builds.
- [x] **EAS project link.** `extra.eas.projectId` is in `app.json` (from `eas init`).
- [x] **App icon and splash.** The Invertalk "Two i's" mark (`docs/brand/`), with light and dark splash screens; template Expo art removed.
- [x] **Xcode image.** All iOS profiles pin `macos-tahoe-26.6-xcode-27.2`.
- [x] **Published privacy policy.** The live page has the consent and Settings opt-out wording, no longer says a decline is collected, and names EU servers.
- [x] **Starter phrases** confirmed — `src/game/phrases.ts`.
- [x] **Store listing.** Copy and URLs in `docs/store/listing.md` (support URL https://www.biszaaltech.com/games/invertalk). Screenshots, the Play feature graphic and the Play icon are in `docs/store/assets/` (see below).
- [ ] **Device QA** of the production build on a real iPhone and a real Android phone: record, reverse, reveal, share, the consent screen, and Settings → Anonymous usage stats. Check one event arrives in PostHog EU after agreeing.

## Builds

| Platform | Build | Version | Notes |
| --- | --- | --- | --- |
| Android | EAS `99c90ced-bd5b-45d5-a75c-26931f41ccbb` | 1.0.0 (versionCode 3) | Production AAB with the EU host and key. Upload this one. |
| Android | EAS `1bb96d1e` | 1.0.0 (versionCode 2) | Do not upload: built before the host variable, so analytics go to the US host and fail. |
| iOS | EAS `587bbbb6` | 1.0.0 (build 2) | iPhone only. Not uploaded: held in favour of build 3, which adds iPad. |
| iOS | not built yet | 1.0.0 (build 3) | First build with iPad support. Signed for the Biszaal Tech Ltd. team; `eas submit` uses App Store Connect app 6850086505. |

Google Play: the first AAB must be uploaded by hand in Play Console. A personal developer account also needs a closed test with at least 12 testers for 14 days before production access.

## Store assets (`docs/store/assets/`)

| File | Use |
| --- | --- |
| `appstore/01-home.png` … `05-reveal.png` | App Store, iPhone 6.9" (1320 × 2868). |
| `appstore-ipad/01-home.png` … `05-reveal.png` | App Store, iPad 13" (2064 × 2752). The app supports iPad from build 3 (`supportsTablet: true`). |
| `play/01-home.png` … `05-reveal.png` | Google Play phone screenshots (1080 × 1920, status bar cropped). |
| `play/feature-graphic-1024x500.png` | Google Play feature graphic. |
| `play/icon-512.png` | Google Play hi-res icon (512 × 512, no alpha). |

Captions match `listing.md`. The screens come from a Release build on the iPhone 17 Pro Max simulator (iOS 27.2, status bar set to 9:41), driven by `source/full-game.maestro.yaml`; the raw captures are in `source/raw/`. The iPad set comes from the iPad Pro 13-inch (M5) simulator on iOS 27.2, driven by `source/ipad-portrait.maestro.yaml` (raw captures in `source/raw-ipad/`); `source/ipad-landscape.maestro.yaml` runs the same game in landscape as a layout check. To re-render, serve the repo root (`python3 -m http.server`) after `npm install`, so the fonts in `node_modules` resolve, then open:

- `docs/store/assets/source/shot.html?shot=01-home&w=1320&h=2868&crop=0&caption=Say%20it.%20%3Cem%3EFlip%20it.%3C%2Fem%3E%20Copy%20it.`. Use `w=1080&h=1920&crop=130` for Play, and `w=2064&h=2752&crop=56&srcw=2064&srch=2752&dir=raw-ipad&radius=0.03` for iPad. `<em>` marks the saffron word.
- `docs/store/assets/source/feature-graphic.html` at a 1024 × 500 viewport.

## Microphone usage string (iOS `NSMicrophoneUsageDescription`)

> $(PRODUCT_NAME) records your voice on this device so you can play a phrase backwards and hear a friend's imitation. Recordings stay on your device and are deleted after the game.

Android requests `RECORD_AUDIO` with an in-app consent screen before the first prompt.

## What the app actually does with data

| Data | Behaviour |
| --- | --- |
| Voice audio | Recorded, reversed and played **on the device only**. Never uploaded. Temp files live in the app cache and are deleted when a game ends, on retry/new phrase, and at every launch. Leaves the device only if the user shares a reveal through the system share sheet. |
| Phrase text | Never sent anywhere. Not in analytics, logs, share caption or crash reports. |
| Analytics (PostHog Cloud EU, when a key is set and the person has agreed) | The client is not created until they agree, and "Not now" sends nothing, including the decline. 12 allowlisted event names: consent shown / accepted / declined (only `consent_accepted` is captured), challenge started (preset id or "custom"), permission result, recording completed (duration, sample rate, channels, encoding), interruptions, reversal timing, challenge finished, share opened/closed, app errors (opaque code + screen name). Plus PostHog's default app/device properties (app version, OS, device model, locale, timezone); **device name is blanked**. A random anonymous ID; no accounts, no identify, no person profiles, no GeoIP, no session replay, no autocapture. Settings → Anonymous usage stats turns capture off immediately and remembers the choice. |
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

> Two players, one device. Player 1 picks or types a short phrase and records it; the app plays it backwards. Player 2 listens and imitates the backwards sound; the app reverses that imitation so it plays forwards — the reveal. Audio never leaves the device unless the user taps Share. No account needed. A recording consent screen appears before the first recording.
