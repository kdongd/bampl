import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { confirm } from '@/components/confirm';
import { BackHeader } from '@/components/Headers';
import { Touchable } from '@/components/Touchable';
import { loginMethods } from '@/format/account';
import { useAuth } from '@/state/Auth';
import { clearRecentVenues } from '@/state/recentVenues';
import { colors, screenPadding, typography } from '@/theme';

/** 설정: 계정 정보 · 탈퇴 */
export default function SettingsScreen() {
  const { me, withdraw } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const askWithdraw = async () => {
    const ok = await confirm(
      '탈퇴할까요?',
      '이메일 · 로그인 수단 · 세이브한 매장이 지워지고 되돌릴 수 없어요. 남긴 리뷰는 누가 썼는지 모르게 남아요.',
      '탈퇴',
    );
    if (!ok) return;
    setBusy(true);
    setError('');
    try {
      await withdraw();
      clearRecentVenues();
      router.dismissTo('/');
    } catch {
      setError('탈퇴하지 못했어요. 다시 시도해 주세요.');
      setBusy(false);
    }
  };

  return (
    <View style={styles.screen}>
      <BackHeader title="설정" />
      <ScrollView contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={[typography.sectionTitle, styles.title]}>
          계정
        </Text>
        <Row label="이메일" value={me?.email ?? '없음'} />
        <Row label="로그인 수단" value={me ? loginMethods(me) : '-'} />

        {!!error && (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        )}
        {me && (
          <Touchable label="탈퇴하기" disabled={busy} onPress={askWithdraw} style={styles.withdraw}>
            <Text style={styles.withdrawText}>탈퇴하기</Text>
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
