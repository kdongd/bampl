import { StyleSheet, Text, View } from 'react-native';

import { useText } from '@/i18n';
import { colors, screenPadding, typography } from '@/theme';

import { LinesSkeleton } from './Skeleton';
import { Touchable } from './Touchable';

/** 불러오는 중. 화면 모양에 맞는 뼈대가 따로 없을 때 쓰는 기본 뼈대 */
export function LoadingView() {
  return <LinesSkeleton />;
}

/** 보여 줄 것이 없음 */
export function EmptyView({ message }: { message: string }) {
  return (
    <View style={styles.box}>
      <Text style={typography.empty}>{message}</Text>
    </View>
  );
}

/** 불러오지 못함 + 다시 시도 */
export function ErrorView({ message, onRetry }: { message: string; onRetry: () => void }) {
  const t = useText().common;
  return (
    <View style={styles.box}>
      <Text accessibilityRole="alert" style={typography.empty}>
        {message}
      </Text>
      <Touchable label={t.retry} onPress={onRetry} style={styles.retry}>
        <Text style={styles.retryText}>{t.retry}</Text>
      </Touchable>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { paddingHorizontal: screenPadding, paddingVertical: 25, gap: 12 },
  retry: {
    alignSelf: 'flex-start',
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 12,
    justifyContent: 'center',
    backgroundColor: colors.accent,
  },
  retryText: { color: colors.onAccent, fontSize: 15, fontWeight: '700' },
});
