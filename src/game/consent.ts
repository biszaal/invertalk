import { CONSENT_VERSION } from '@/config';

export type ConsentRecord = {
  version: number;
  acceptedAt: string;
  /**
   * Anonymous analytics. Missing means on: a record saved before the Settings
   * switch still counts as agreed, because that agreement included usage stats.
   * `false` is an explicit opt-out and stays on the device.
   */
  analytics?: boolean;
};

function analyticsChoice(value: unknown): boolean | undefined {
  return value === true || value === false ? value : undefined;
}

/** Parses the stored consent file; anything missing or malformed counts as no consent. */
export function parseConsent(json: string | null): ConsentRecord | null {
  if (!json) return null;
  try {
    const value: unknown = JSON.parse(json);
    if (
      typeof value === 'object' &&
      value !== null &&
      typeof (value as ConsentRecord).version === 'number' &&
      typeof (value as ConsentRecord).acceptedAt === 'string'
    ) {
      const { version, acceptedAt } = value as ConsentRecord;
      const analytics = analyticsChoice((value as { analytics?: unknown }).analytics);
      return analytics === undefined ? { version, acceptedAt } : { version, acceptedAt, analytics };
    }
    return null;
  } catch {
    return null;
  }
}

export function isConsentCurrent(record: ConsentRecord | null, version: number = CONSENT_VERSION): boolean {
  return record !== null && record.version === version;
}

/** True only after the current recording agreement, and only if analytics was not turned off. */
export function analyticsAllowed(record: ConsentRecord | null, version: number = CONSENT_VERSION): boolean {
  return isConsentCurrent(record, version) && record?.analytics !== false;
}

/** The record written when someone taps I agree. That agreement opts in to anonymous stats. */
export function acceptedConsentRecord(now: Date, version: number = CONSENT_VERSION): ConsentRecord {
  return { version, acceptedAt: now.toISOString(), analytics: true };
}

/** Remembers an on/off choice without touching the recording agreement, and without copying stray fields. */
export function consentWithAnalytics(record: ConsentRecord, enabled: boolean): ConsentRecord {
  return { version: record.version, acceptedAt: record.acceptedAt, analytics: enabled };
}
