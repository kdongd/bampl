import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useText } from '@/i18n';
import { colors, screenPadding, typography } from '@/theme';

import { Touchable } from './Touchable';

/** 불러오는 중 */
export function LoadingView() {
  const t = useText().common;
  return (
    <View style={styles.box}>
      <ActivityIndicator accessibilityLabel={t.loading} color={colors.accent} />
    </View>
  );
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
