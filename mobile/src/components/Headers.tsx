import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { useText } from '@/i18n';
import { colors, screenPadding, touchSize, typography } from '@/theme';

import { Touchable } from './Touchable';

/** 하단 탭 화면의 큰 제목 (지도 · 행사 · 세이브 · 마이) */
export function PageHeader({ title }: { title: string }) {
  return (
    <View style={styles.page}>
      <Text accessibilityRole="header" style={typography.pageTitle}>
        {title}
      </Text>
    </View>
  );
}

/** 뒤로 갈 화면이 없으면(공유 링크로 바로 열었을 때) 홈으로 */
function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

/** 안쪽 화면의 뒤로 가기 + 제목 */
export function BackHeader({ title }: { title: string }) {
  const t = useText().common;
  return (
    <View style={styles.back}>
      <Touchable label={t.back} onPress={goBack} style={styles.circle}>
        <Feather name="chevron-left" size={25} color={colors.ink} />
      </Touchable>
      <Text accessibilityRole="header" style={typography.title}>
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: screenPadding, paddingTop: 12, paddingBottom: 9 },
  back: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  circle: { width: touchSize, height: touchSize, alignItems: 'center', justifyContent: 'center' },
});
