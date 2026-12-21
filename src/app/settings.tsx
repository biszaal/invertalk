import Feather from '@expo/vector-icons/Feather';
import Constants from 'expo-constants';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Switch, View } from 'react-native';

import { applyAnalyticsChoice } from '@/analytics';
import { PRIVACY_POLICY_URL } from '@/config';
import { analyticsAllowed, consentWithAnalytics, isConsentCurrent, type ConsentRecord } from '@/game/consent';
import { readConsent } from '@/game/consentStore';
import type { IconName } from '@/ui/Button';
import { formatDate } from '@/ui/formatDate';
import { Mark } from '@/ui/Mark';
import { Screen } from '@/ui/Screen';
import { Txt } from '@/ui/Txt';
import { useTheme } from '@/ui/theme';

function statsDetail(consent: ConsentRecord | null | undefined): string {
  if (consent === undefined) return ' ';
  if (!isConsentCurrent(consent)) return 'Off until you agree';
  return analyticsAllowed(consent) ? 'Sending anonymous events' : 'Not sending anything';
}

export default function SettingsScreen() {
  const t = useTheme();
  const [consent, setConsent] = useState<ConsentRecord | null | undefined>(undefined);
  // Bumped on each switch so a slow disk read cannot put the toggle back.
  const choice = useRef(0);

  useFocusEffect(
    useCallback(() => {
      const ticket = choice.current;
      let active = true;
      void readConsent().then((record) => {
        if (active && ticket === choice.current) setConsent(record);
      });
      return () => {
        active = false;
      };
    }, [])
  );

  const canToggle = !!consent && isConsentCurrent(consent);
  const statsOn = analyticsAllowed(consent ?? null);

  const onStats = (enabled: boolean) => {
    if (!consent || !isConsentCurrent(consent)) return;
    const previous = consent;
    const next = consentWithAnalytics(consent, enabled);
    const ticket = ++choice.current;
    setConsent(next);
    void applyAnalyticsChoice(next).then((saved) => {
      if (ticket !== choice.current) return;
      if (!saved) setConsent(previous);
    });
  };

  const config = Constants.expoConfig;
  const build = Platform.OS === 'ios' ? config?.ios?.buildNumber : config?.android?.versionCode;

  return (
    <Screen eyebrow="Settings" title="Privacy and you.">
      <Txt variant="body">Recordings stay on this device and are deleted after each game.</Txt>
      <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}>
        <Row icon="shield" label="Privacy policy" detail="biszaaltech.com" onPress={() => void Linking.openURL(PRIVACY_POLICY_URL)} divider />
        <Row
          icon="mic"
          label="Recording consent"
          detail={consent === undefined ? ' ' : consent ? `Agreed on ${formatDate(consent.acceptedAt)}` : 'Not agreed yet'}
          onPress={() => router.push({ pathname: '/consent', params: { mode: 'review' } })}
          divider
        />
        <ToggleRow
          icon="bar-chart-2"
          label="Anonymous usage stats"
          detail={statsDetail(consent)}
          value={statsOn}
          disabled={!canToggle}
          onValueChange={onStats}
        />
      </View>
      <View style={styles.about}>
        <Mark size={28} />
        <Txt variant="meta">{`Invertalk ${config?.version ?? '?'}${build ? ` (${build})` : ''}`}</Txt>
      </View>
    </Screen>
  );
}

function ToggleRow({
  icon,
  label,
  detail,
  value,
  disabled,
  onValueChange,
}: {
  icon: IconName;
  label: string;
  detail: string;
  value: boolean;
  disabled?: boolean;
  onValueChange: (value: boolean) => void;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={`${label}. ${detail}`}
      accessibilityState={{ checked: value, disabled: !!disabled }}
      disabled={disabled}
      onPress={() => onValueChange(!value)}
      style={({ pressed }) => [styles.row, pressed && !disabled && styles.pressed]}>
      <View style={[styles.rowIcon, { backgroundColor: t.selectedBg }]}>
        <Feather name={icon} size={17} color={t.text} />
      </View>
      <View style={styles.rowText}>
        <Txt variant="label">{label}</Txt>
        <Txt variant="meta">{detail}</Txt>
      </View>
      <Switch
        accessible={false}
        importantForAccessibility="no"
        pointerEvents="none"
        value={value}
        disabled={disabled}
        trackColor={{ false: t.border, true: t.accent }}
        thumbColor={value ? t.onAccent : t.surface}
        ios_backgroundColor={t.border}
      />
    </Pressable>
  );
}

function Row({ icon, label, detail, onPress, divider }: { icon: IconName; label: string; detail: string; onPress: () => void; divider?: boolean }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}. ${detail}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, divider && { borderBottomWidth: 1, borderBottomColor: t.border }, pressed && styles.pressed]}>
      <View style={[styles.rowIcon, { backgroundColor: t.selectedBg }]}>
        <Feather name={icon} size={17} color={t.text} />
      </View>
      <View style={styles.rowText}>
        <Txt variant="label">{label}</Txt>
        <Txt variant="meta">{detail}</Txt>
      </View>
      <Feather name="chevron-right" size={18} color={t.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 24, borderWidth: 1, paddingHorizontal: 16 },
  row: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12 },
  rowIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  rowText: { flex: 1, gap: 3 },
  pressed: { opacity: 0.7 },
  about: { marginTop: 'auto', flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 16 },
});
