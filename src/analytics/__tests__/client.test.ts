import PostHog from 'posthog-react-native';
import { Platform } from 'react-native';

import { readConsent, rememberAnalytics } from '@/game/consentStore';

import {
  applyAnalyticsChoice,
  initAnalytics,
  resetAnalyticsForTests,
  setAnalyticsKeyForTests,
  startAnalyticsAfterConsent,
  syncAnalyticsWithConsent,
  track,
} from '../index';

type FakeClient = {
  calls: string[];
  capture: jest.Mock;
  optIn: jest.Mock;
  optOut: jest.Mock;
  reset: jest.Mock;
};

const instances = (): FakeClient[] => (PostHog as unknown as { instances: FakeClient[] }).instances;
const read = readConsent as jest.Mock;
const remember = rememberAnalytics as jest.Mock;

jest.mock('posthog-react-native', () => {
  const created: FakeClient[] = [];
  const ctor = jest.fn().mockImplementation(() => {
    const inst: FakeClient = {
      calls: [],
      capture: jest.fn(),
      optIn: jest.fn(() => Promise.resolve()),
      optOut: jest.fn(),
      reset: jest.fn(),
    };
    inst.optOut.mockImplementation(() => {
      inst.calls.push('optOut');
      return Promise.resolve();
    });
    inst.reset.mockImplementation(() => {
      inst.calls.push('reset');
    });
    created.push(inst);
    return inst;
  });
  return Object.assign(ctor, { __esModule: true, default: ctor, instances: created });
});

jest.mock('@/game/consentStore', () => ({
  readConsent: jest.fn(async () => null),
  rememberAnalytics: jest.fn(async () => {}),
}));

const agreed = { version: 1, acceptedAt: '2026-11-25T10:00:00.000Z', analytics: true };

beforeEach(() => {
  instances().length = 0;
  (PostHog as unknown as jest.Mock).mockClear();
  resetAnalyticsForTests();
  read.mockReset();
  read.mockResolvedValue(null);
  remember.mockReset();
  remember.mockResolvedValue(undefined);
  setAnalyticsKeyForTests('phc_test');
});

test('nothing is constructed or sent before consent, including a decline', async () => {
  track({ name: 'consent_shown' });
  track({ name: 'consent_declined' });
  track({ name: 'consent_accepted' });
  await syncAnalyticsWithConsent();
  expect(PostHog).not.toHaveBeenCalled();
  expect(instances()).toHaveLength(0);
});

test('a stored opt-out does not construct a client', async () => {
  read.mockResolvedValue({ ...agreed, analytics: false });
  await syncAnalyticsWithConsent();
  expect(PostHog).not.toHaveBeenCalled();
});

test('agreement creates one opted-in client and still drops shown and declined', async () => {
  read.mockResolvedValue(agreed);
  await syncAnalyticsWithConsent();
  expect(PostHog).toHaveBeenCalledTimes(1);
  const [key, options] = (PostHog as unknown as jest.Mock).mock.calls[0];
  expect(key).toBe('phc_test');
  expect(options).toEqual(
    expect.objectContaining({
      host: 'https://us.i.posthog.com',
      defaultOptIn: false,
      enableSessionReplay: false,
      captureAppLifecycleEvents: false,
      disableGeoip: true,
      personProfiles: 'never',
      preloadFeatureFlags: false,
      disableRemoteFeatureFlags: true,
      sendFeatureFlagEvent: false,
      disableSurveys: true,
      errorTracking: { autocapture: false },
      rageClickConfig: { enabled: false },
    })
  );
  expect(options.before_send({ event: 'Application Opened', properties: { phrase: 'Please pass the salt' } })).toBeNull();
  expect(options.before_send({ event: '$rageclick' })).toBeNull();
  expect(options.before_send({ event: 'consent_accepted' })).toEqual({ event: 'consent_accepted' });
  expect(options.customAppProperties({ $device_name: "Bishal's phone", $os: 'ios' })).toEqual({
    $device_name: null,
    $os: 'ios',
  });

  const platform = Platform.OS === 'ios' ? 'ios' : 'android';
  track({ name: 'consent_shown' });
  track({ name: 'consent_declined' });
  track({ name: 'consent_accepted' });
  track({
    name: 'challenge_started',
    phrase_source: 'custom',
    phrase_text: 'Please pass the salt',
  } as unknown as Parameters<typeof track>[0]);
  expect(instances()[0].optIn).toHaveBeenCalledTimes(1);
  expect(instances()[0].capture).toHaveBeenCalledTimes(2);
  expect(instances()[0].capture).toHaveBeenCalledWith('consent_accepted', { platform });
  expect(instances()[0].capture).toHaveBeenCalledWith('challenge_started', { platform, phrase_source: 'custom' });
});

test('turning stats off opts out and resets, and turning them on resumes', async () => {
  read.mockResolvedValue(agreed);
  await syncAnalyticsWithConsent();

  const stopped = await applyAnalyticsChoice({ ...agreed, analytics: false });
  expect(stopped).toEqual({ ...agreed, analytics: false });
  expect(remember).toHaveBeenCalledWith({ ...agreed, analytics: false });
  expect(instances()[0].calls).toEqual(['optOut', 'reset', 'optOut']);

  track({ name: 'challenge_finished', total_duration_ms: 1200 });
  expect(instances()[0].capture).not.toHaveBeenCalled();

  const resumed = await applyAnalyticsChoice(agreed);
  expect(resumed).toEqual(agreed);
  expect(PostHog).toHaveBeenCalledTimes(2);
  track({ name: 'share_clicked', share_type: 'audio' });
  expect(instances()[1].optIn).toHaveBeenCalledTimes(1);
  expect(instances()[1].capture).toHaveBeenCalledWith('share_clicked', {
    platform: Platform.OS === 'ios' ? 'ios' : 'android',
    share_type: 'audio',
  });
});

test('an in-flight launch read cannot undo an agreement that just happened', async () => {
  let release: (record: null) => void = () => {};
  read.mockImplementation(() => new Promise((resolve) => { release = resolve; }));
  const pending = syncAnalyticsWithConsent();
  startAnalyticsAfterConsent();
  release(null);
  await pending;
  expect(PostHog).toHaveBeenCalledTimes(1);
  track({ name: 'consent_accepted' });
  expect(instances()[0].capture).toHaveBeenCalledTimes(1);
});

test('a slower opt-out cannot overwrite a later opt-in', async () => {
  let release: () => void = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  let blocked = true;
  remember.mockImplementation(async () => {
    if (blocked) {
      blocked = false;
      await gate;
    }
  });

  read.mockResolvedValue(agreed);
  await syncAnalyticsWithConsent();
  const off = applyAnalyticsChoice({ ...agreed, analytics: false });
  const on = applyAnalyticsChoice(agreed);
  release();
  expect(await off).toBeNull();
  expect(await on).toEqual(agreed);
  expect(remember).toHaveBeenLastCalledWith(agreed);
  expect(instances()[0].calls).toEqual([]);
  expect(PostHog).toHaveBeenCalledTimes(1);
});

test('no key means no client even after agreement', () => {
  setAnalyticsKeyForTests(null);
  initAnalytics();
  startAnalyticsAfterConsent();
  track({ name: 'consent_accepted' });
  expect(PostHog).not.toHaveBeenCalled();
});
