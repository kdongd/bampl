import { StyleSheet, View } from 'react-native';

import { ActionButton } from '@/components/ActionButton';
import { PageHeader } from '@/components/Headers';
import { EmptyView } from '@/components/StateView';
import { useAuth } from '@/state/Auth';
import { colors, screenPadding } from '@/theme';

export default function SavedScreen() {
  const { signedIn, openLogin } = useAuth();

  return (
    <View style={styles.screen}>
      <PageHeader title="세이브" />
      {signedIn ? (
        <EmptyView message="매장 상세에서 세이브하면 여기에 모여요." />
      ) : (
        <>
          <EmptyView message="로그인하면 세이브한 매장을 모아 볼 수 있어요." />
          <View style={styles.action}>
            <ActionButton label="로그인 · 회원가입" onPress={() => openLogin('/saved')} />
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  action: { paddingHorizontal: screenPadding },
});
