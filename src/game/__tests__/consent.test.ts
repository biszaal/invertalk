import { acceptedConsentRecord, analyticsAllowed, consentWithAnalytics, isConsentCurrent, parseConsent } from '../consent';

test('parseConsent rejects missing, broken and mis-shaped JSON', () => {
  expect(parseConsent(null)).toBeNull();
  expect(parseConsent('{')).toBeNull();
  expect(parseConsent('{"version":"1"}')).toBeNull();
  expect(parseConsent('{"version":1}')).toBeNull();
  expect(parseConsent('[]')).toBeNull();
});

test('parseConsent reads a valid record', () => {
  expect(parseConsent('{"version":1,"acceptedAt":"2026-11-25T10:00:00.000Z"}')).toEqual({
    version: 1,
    acceptedAt: '2026-11-25T10:00:00.000Z',
  });
});

test('isConsentCurrent needs a record at the current version', () => {
  expect(isConsentCurrent(null)).toBe(false);
  expect(isConsentCurrent({ version: 0, acceptedAt: 'x' })).toBe(false);
  expect(isConsentCurrent({ version: 1, acceptedAt: 'x' })).toBe(true);
  expect(isConsentCurrent({ version: 1, acceptedAt: 'x' }, 2)).toBe(false);
});

test('parseConsent keeps an analytics boolean and drops anything else', () => {
  expect(parseConsent('{"version":1,"acceptedAt":"2026-11-25T10:00:00.000Z","analytics":false,"phrase":"secret"}')).toEqual({
    version: 1,
    acceptedAt: '2026-11-25T10:00:00.000Z',
    analytics: false,
  });
  expect(parseConsent('{"version":1,"acceptedAt":"x","analytics":"no"}')).toEqual({ version: 1, acceptedAt: 'x' });
});

test('analytics stays off until the current agreement, and an opt-out is remembered', () => {
  expect(analyticsAllowed(null)).toBe(false);
  expect(analyticsAllowed({ version: 0, acceptedAt: 'x', analytics: true })).toBe(false);
  expect(analyticsAllowed({ version: 1, acceptedAt: 'x' })).toBe(true);
  expect(analyticsAllowed({ version: 1, acceptedAt: 'x', analytics: true })).toBe(true);
  expect(analyticsAllowed({ version: 1, acceptedAt: 'x', analytics: false })).toBe(false);
});

test('agreeing opts in, and the switch only changes that flag', () => {
  expect(acceptedConsentRecord(new Date('2026-11-25T10:00:00.000Z'))).toEqual({
    version: 1,
    acceptedAt: '2026-11-25T10:00:00.000Z',
    analytics: true,
  });
  expect(consentWithAnalytics({ version: 1, acceptedAt: 'x', analytics: true }, false)).toEqual({
    version: 1,
    acceptedAt: 'x',
    analytics: false,
  });
});
