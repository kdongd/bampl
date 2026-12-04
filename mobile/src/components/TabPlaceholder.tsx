import { StyleSheet, View } from 'react-native';

import { colors } from '@/theme';

import { PageHeader } from './Headers';
import { EmptyView } from './StateView';

/** 아직 기능이 붙지 않은 하단 탭 화면 — 제목과 안내 한 줄 */
export function TabPlaceholder({ title, message }: { title: string; message: string }) {
  return (
    <View style={styles.screen}>
      <PageHeader title={title} />
      <EmptyView message={message} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
});
