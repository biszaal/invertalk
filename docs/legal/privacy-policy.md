# Invertalk privacy policy

The published policy is **https://www.biszaaltech.com/games/invertalk/privacy**.

Its source is `src/pages/InvertalkPrivacy.tsx` in the biszaal-tech-website repo; edit it there. This repo keeps no copy, so the two can't drift apart. The app links to the URL from `src/config.ts` (`PRIVACY_POLICY_URL`), in Settings and on the consent screen.

If the app's audio handling, analytics events, PostHog region or plan change, update that page before the build ships.

## Opt-out to add on the published page

Anonymous usage stats now start only after the person agrees, and Settings has a switch to turn them off. The published page does not say that yet, and section 4 still says a decline is sent. Add this to section 8 (Your Choices and Rights). Do not change the legal name on the page.

> You can turn anonymous usage stats off in the app under Settings, "Anonymous usage stats". Turning it off stops collection immediately and is remembered on this phone. If you choose "Not now" on the recording notice, nothing is sent, including the fact that you declined.

In section 4, stop saying the recording notice being shown or declined is collected. The app sends `consent_accepted` after agreement. It does not send `consent_shown` or `consent_declined`. Those names stay on the allowlist only so a stray property is still stripped.
