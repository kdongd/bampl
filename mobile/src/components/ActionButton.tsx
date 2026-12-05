import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps } from 'react';
import { StyleSheet, Text } from 'react-native';

import { colors } from '@/theme';

import { Touchable } from './Touchable';

/** 옅은 회색 바탕의 둥근 버튼 — MY 화면의 줄 버튼 */
export function ActionButton({
  label,
  icon,
  disabled,
  onPress,
}: {
  label: string;
  icon?: ComponentProps<typeof Feather>['name'];
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Touchable label={label} disabled={disabled} onPress={onPress} style={[styles.button, disabled && styles.dim]}>
      {icon && <Feather name={icon} size={17} color={colors.ink} />}
      <Text style={styles.text}>{label}</Text>
    </Touchable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    borderRadius: 12,
    paddingHorizontal: 13,
    flexDirection: 'row',
    gap: 7,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.panel,
  },
  dim: { opacity: 0.5 },
  text: { fontSize: 15, fontWeight: '600', color: colors.ink },
});
