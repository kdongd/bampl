import Feather from '@expo/vector-icons/Feather';
import { StyleSheet, Text } from 'react-native';

import { colors } from '@/theme';

import { Touchable } from './Touchable';

type ChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: keyof typeof Feather.glyphMap;
  /** 누르면 고르는 시트가 열리는 칩 (아래 화살표) */
  more?: boolean;
  /** 누르면 풀리는 칩 (오른쪽 X) */
  clear?: boolean;
};

/** 필터 칩. 고르면 검은 바탕 (매장 · 행사 목록이 같이 쓴다) */
export function Chip({ label, selected, onPress, icon, more, clear }: ChipProps) {
  const tint = selected ? colors.onAccent : colors.ink;
  return (
    <Touchable label={label} selected={selected} onPress={onPress} style={[styles.chip, selected && styles.selected]}>
      {icon && <Feather name={icon} size={13} color={tint} />}
      <Text style={[styles.label, { color: tint }]}>{label}</Text>
      {more && <Feather name="chevron-down" size={14} color={tint} />}
      {clear && <Feather name="x" size={14} color={tint} />}
    </Touchable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    borderRadius: 17,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.outline,
    backgroundColor: colors.background,
  },
  selected: { backgroundColor: colors.accent, borderColor: colors.accent },
  label: { fontSize: 13, fontWeight: '600' },
});
