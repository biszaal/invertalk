import { File, Paths } from 'expo-file-system';

import { acceptedConsentRecord, isConsentCurrent, parseConsent, type ConsentRecord } from './consent';

const CONSENT_FILE = 'invertalk-consent.json';

/** Consent lives in app-private documents (not the cache, which the OS may clear). */
export async function readConsent(): Promise<ConsentRecord | null> {
  try {
    const file = new File(Paths.document, CONSENT_FILE);
    if (!file.exists) return null;
    return parseConsent(await file.text());
  } catch {
    return null;
  }
}

async function writeConsent(record: ConsentRecord): Promise<void> {
  await new File(Paths.document, CONSENT_FILE).write(JSON.stringify(record));
}

export async function acceptConsent(now: Date): Promise<void> {
  await writeConsent(acceptedConsentRecord(now));
}

/** Persists the Settings switch. No current recording agreement means there is nothing to update. */
export async function rememberAnalytics(record: ConsentRecord): Promise<void> {
  if (!isConsentCurrent(record)) return;
  await writeConsent({
    version: record.version,
    acceptedAt: record.acceptedAt,
    analytics: record.analytics !== false,
  });
}
