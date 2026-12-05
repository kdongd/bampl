import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { confirm } from '@/components/confirm';
import { BackHeader } from '@/components/Headers';
import { Touchable } from '@/components/Touchable';
import { loginMethods } from '@/format/account';
import { text, useText } from '@/i18n';
import { useAuth } from '@/state/Auth';
import { clearRecentVenues } from '@/state/recentVenues';
import { colors, screenPadding, typography } from '@/theme';

/** 설정: 계정 정보 · 탈퇴 */
export default function SettingsScreen() {
  const { me, withdraw } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const account = useText().account;
  const t = account.settings;

  const askWithdraw = async () => {
    const messages = text().account.settings;
    const ok = await confirm(messages.withdrawTitle, messages.withdrawMessage, messages.withdrawOk);
    if (!ok) return;
    setBusy(true);
    setError('');
    try {
      await withdraw();
      clearRecentVenues();
      router.dismissTo('/');
    } catch {
      setError(messages.withdrawFailed);
      setBusy(false);
    }
  };

  return (
    <View style={styles.screen}>
      <BackHeader title={t.title} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={[typography.sectionTitle, styles.title]}>
          {t.account}
        </Text>
        <Row label={account.email} value={me?.email ?? account.none} />
        <Row label={t.loginMethods} value={me ? loginMethods(me, account) : '-'} />

        {!!error && (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        )}
        {me && (
          <Touchable label={t.withdraw} disabled={busy} onPress={askWithdraw} style={styles.withdraw}>
            <Text style={styles.withdrawText}>{t.withdraw}</Text>
          </Touchable>
        )}
      </ScrollView>
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text numberOfLines={1} style={styles.value}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: screenPadding, paddingTop: 20, paddingBottom: 40 },
  title: { marginBottom: 4 },
  row: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  label: { fontSize: 15, color: colors.ink },
  value: { flex: 1, textAlign: 'right', fontSize: 14, color: colors.muted },
  error: { marginTop: 16, color: colors.danger, fontSize: 14 },
  withdraw: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', marginTop: 32 },
  withdrawText: { color: colors.muted, fontSize: 13, textDecorationLine: 'underline' },
});
