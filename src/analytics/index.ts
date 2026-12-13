import PostHog from 'posthog-react-native';
import { Platform } from 'react-native';

import { analyticsAllowed, type ConsentRecord } from '@/game/consent';
import { readConsent, rememberAnalytics } from '@/game/consentStore';

import { isAllowlistedEvent, isCapturedEvent, toPayload, type AnalyticsEvent } from './events';

type AnalyticsClient = {
  capture: (event: string, properties?: Record<string, string | number | boolean>) => void;
  optIn: () => Promise<void>;
  optOut: () => Promise<void>;
  reset: () => void;
};

let client: AnalyticsClient | null = null;
let generation = 0;
/** Serializes Settings writes so a slow opt-out cannot overwrite a later opt-in. */
let choiceQueue: Promise<void> = Promise.resolve();
/** Tests only. `null` means no key; a string is the key. Unset uses the Expo env. */
let keyForTests: string | null | undefined;

export function setAnalyticsKeyForTests(key: string | null): void {
  keyForTests = key;
}

function apiKey(): string | undefined {
  if (keyForTests !== undefined) return keyForTests || undefined;
  // Static access so Expo inlines the public key. Dynamic access is empty in a release build.
  const key = process.env.EXPO_PUBLIC_POSTHOG_KEY;
  return key ? key : undefined;
}

function apiHost(): string {
  const host = process.env.EXPO_PUBLIC_POSTHOG_HOST;
  return host ? host : 'https://us.i.posthog.com';
}

/**
 * PostHog with everything automatic switched off: no session replay, no
 * touch autocapture (no PostHogProvider — it reads tapped labels, which
 * include phrase text), no lifecycle events, no exception autocapture
 * (messages can contain file paths), no IP geolocation, no feature-flag
 * or survey fetches, and no device name (often the owner's name on Android).
 * `defaultOptIn: false` so constructing the client does not capture; `optIn`
 * runs only after our own consent check. Without a key, analytics is a no-op.
 */
function createClient(key: string): AnalyticsClient {
  return new PostHog(key, {
    host: apiHost(),
    defaultOptIn: false,
    enableSessionReplay: false,
    captureAppLifecycleEvents: false,
    errorTracking: { autocapture: false },
    disableGeoip: true,
    personProfiles: 'never',
    preloadFeatureFlags: false,
    disableRemoteFeatureFlags: true,
    sendFeatureFlagEvent: false,
    disableSurveys: true,
    capturePushNotificationSubscriptions: false,
    capturePushNotificationOpened: false,
    rageClickConfig: { enabled: false },
    customAppProperties: (properties) => ({ ...properties, $device_name: null }),
    before_send: (event) => (isAllowlistedEvent(event.event) ? event : null),
  });
}

/** Creates the client when a key is set. Safe to call more than once. */
export function initAnalytics(): void {
  if (client) return;
  const key = apiKey();
  if (!key) return;
  try {
    const created = createClient(key);
    client = created;
    // A previous opt-out is persisted inside PostHog. Our file is the source of
    // truth, and this function is only called once that file says stats are on.
    void created.optIn().catch(() => {});
  } catch {
    client = null; // analytics must never break the game
  }
}

/** Launch path: read the consent file, and only then create a client. */
export async function syncAnalyticsWithConsent(): Promise<void> {
  const ticket = ++generation;
  const record = await readConsent();
  if (ticket !== generation) return;
  if (analyticsAllowed(record)) initAnalytics();
}

/** Called after `acceptConsent` has been saved. Invalidates an in-flight launch read. */
export function startAnalyticsAfterConsent(): void {
  generation += 1;
  initAnalytics();
}

/**
 * Settings switch. The record is the full choice to store (recording agreement
 * unchanged). A newer choice supersedes an older in-flight write.
 */
export function applyAnalyticsChoice(record: ConsentRecord): Promise<ConsentRecord | null> {
  const ticket = ++generation;
  const run = choiceQueue.then(async () => {
    if (ticket !== generation) return null;
    try {
      await rememberAnalytics(record);
    } catch {
      return null;
    }
    if (ticket !== generation) return null;
    if (analyticsAllowed(record)) initAnalytics();
    else await stopAnalytics();
    return record;
  });
  choiceQueue = run.then(
    () => {},
    () => {}
  );
  return run;
}

/** Drops the client first so `track` stops, then tells PostHog to opt out and forget the id. */
async function stopAnalytics(): Promise<void> {
  const current = client;
  client = null;
  if (!current) return;
  try {
    await current.optOut();
  } catch {
    // Capture is already stopped: track() sees no client.
  }
  try {
    // reset() clears the anonymous id. With defaultOptIn false it also leaves
    // capture off, but it clears the persisted opt-out flag, so opt out again.
    current.reset();
  } catch {
    // The id may survive; the next opt-out still blocks capture.
  }
  try {
    await current.optOut();
  } catch {
    // Already opted out, or the native call failed. Nothing further is captured.
  }
}

/** Sends one allowlisted event; properties pass through toPayload's filter. */
export function track(e: AnalyticsEvent): void {
  if (!client || !isCapturedEvent(e.name)) return;
  const { event, properties } = toPayload(e, Platform.OS === 'ios' ? 'ios' : 'android');
  try {
    client.capture(event, properties);
  } catch {
    // Never let analytics affect play.
  }
}

/** Test seam. Production code never calls this. */
export function resetAnalyticsForTests(): void {
  client = null;
  generation = 0;
  choiceQueue = Promise.resolve();
  keyForTests = undefined;
}
