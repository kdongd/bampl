import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps } from 'react';
import { StyleSheet, Text } from 'react-native';

import { Touchable } from '@/components/Touchable';
import { colors } from '@/theme';

type Props = {
  icon: ComponentProps<typeof Feather>['name'];
  label: string;
  /** 오른쪽 회색 글자 (예: 개수) */
  value?: string;
  onPress: () => void;
};

/** MY · 설정의 한 줄 메뉴: 왼쪽 라인 아이콘 · 이름, 오른쪽 화살표 */
export function MenuRow({ icon, label, value, onPress }: Props) {
  return (
    <Touchable label={label} onPress={onPress} style={styles.row}>
      <Feather name={icon} size={19} color={colors.ink} />
      <Text style={styles.label}>{label}</Text>
      {value && <Text style={styles.value}>{value}</Text>}
      <Feather name="chevron-right" size={18} color={colors.muted} />
    </Touchable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 12 },
  label: { flex: 1, fontSize: 15, color: colors.ink },
  value: { fontSize: 14, color: colors.muted },
});
