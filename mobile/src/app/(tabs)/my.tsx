import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { ActionButton } from '@/components/ActionButton';
import { confirm } from '@/components/confirm';
import { PageHeader } from '@/components/Headers';
import { LoadingView } from '@/components/StateView';
import { Touchable } from '@/components/Touchable';
import { loginMethods } from '@/format/account';
import { useAuth } from '@/state/Auth';
import { colors, screenPadding } from '@/theme';

/** MY: 내 계정 · 로그아웃 · 탈퇴. 로그인 전에는 로그인 버튼 하나 */
export default function MyScreen() {
  const { ready, signedIn, me, signOut, withdraw, openLogin } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function run(action: () => Promise<void>, failMessage: string) {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch {
      setError(failMessage);
    } finally {
      setBusy(false);
    }
  }

  const askWithdraw = async () => {
    const ok = await confirm(
      '탈퇴할까요?',
      '이메일 · 로그인 수단 · 세이브한 매장이 지워지고 되돌릴 수 없어요. 남긴 리뷰는 누가 썼는지 모르게 남아요.',
      '탈퇴',
    );
    if (ok) await run(withdraw, '탈퇴하지 못했어요. 다시 시도해 주세요.');
  };

  return (
    <View style={styles.screen}>
      <PageHeader title="마이" />
      {!ready || (signedIn && !me) ? (
        <LoadingView />
      ) : (
        <ScrollView contentContainerStyle={styles.section}>
          <Text style={styles.muted}>내 계정</Text>
          <Text style={styles.name}>{me ? (me.email ?? '밤플 회원') : '로그인하지 않았어요'}</Text>
          {me && <Text style={styles.muted}>{loginMethods(me)}로 로그인</Text>}

          {me ? (
            <ActionButton label="로그아웃" disabled={busy} onPress={() => run(signOut, '로그아웃하지 못했어요.')} />
          ) : (
            <ActionButton label="로그인 · 회원가입" onPress={() => openLogin('/my')} />
          )}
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
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  section: { paddingHorizontal: screenPadding, paddingVertical: 10, gap: 10 },
  muted: { color: colors.muted, fontSize: 14, lineHeight: 21 },
  name: { color: colors.ink, fontSize: 20, fontWeight: '700' },
  error: { color: '#9A331C', fontSize: 14 },
  withdraw: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', marginTop: 24 },
  withdrawText: { color: colors.muted, fontSize: 13, textDecorationLine: 'underline' },
});
