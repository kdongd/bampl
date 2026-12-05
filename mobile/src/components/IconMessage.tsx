import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, screenPadding, typography } from '@/theme';

import { ActionButton } from './ActionButton';

type Props = {
  icon: ComponentProps<typeof Feather>['name'];
  message: string;
  /** 아래 버튼 (예: 매장 둘러보기) */
  action?: { label: string; onPress: () => void };
};

/** 빈 화면 · 준비 중: 옅은 동그라미 안 라인 아이콘 + 안내 문구 (+ 버튼) */
export function IconMessage({ icon, message, action }: Props) {
  return (
    <View style={styles.box}>
      <View style={styles.circle}>
        <Feather name={icon} size={28} color={colors.ink} />
      </View>
      <Text style={[typography.empty, styles.message]}>{message}</Text>
      {action && (
        <View style={styles.action}>
          <ActionButton label={action.label} onPress={action.onPress} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', paddingHorizontal: screenPadding, paddingTop: 72, paddingBottom: 40, gap: 14 },
  circle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.panel,
  },
  message: { textAlign: 'center' },
  action: { marginTop: 6, minWidth: 160 },
});
