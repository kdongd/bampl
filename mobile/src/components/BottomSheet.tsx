import Feather from '@expo/vector-icons/Feather';
import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useText } from '@/i18n';
import { colors, touchSize, typography } from '@/theme';

import { Touchable } from './Touchable';

type Props = { open: boolean; title: string; onClose: () => void; children: ReactNode };

/** 아래에서 올라오는 시트 (필터 고르기 등). 바깥을 누르거나 X로 닫는다. */
export function BottomSheet({ open, title, onClose, children }: Props) {
  const insets = useSafeAreaInsets();
  const t = useText().common;

  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.area}>
        <Pressable accessibilityLabel={t.close} onPress={onClose} style={StyleSheet.absoluteFill} />
        <View accessibilityViewIsModal style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <View style={styles.head}>
            <Text accessibilityRole="header" style={typography.title}>
              {title}
            </Text>
            <Touchable label={t.close} onPress={onClose} style={styles.close}>
              <Feather name="x" size={22} color={colors.ink} />
            </Touchable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled">{children}</ScrollView>
        </View>
      </View>
    </Modal>
  );
}

/** 시트 안의 고르기 한 줄 (고른 것은 체크 표시) */
export function SheetOption({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Touchable label={label} selected={selected} onPress={onPress} style={styles.option}>
      <Text style={[styles.optionText, selected && styles.selectedText]}>{label}</Text>
      {selected && <Feather name="check" size={20} color={colors.ink} />}
    </Touchable>
  );
}

const styles = StyleSheet.create({
  area: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0, 0, 0, 0.55)' },
  sheet: {
    maxHeight: '80%',
    paddingHorizontal: 22,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: colors.background,
  },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10 },
  close: { width: touchSize, height: touchSize, alignItems: 'center', justifyContent: 'center' },
  option: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  optionText: { fontSize: 16, color: colors.ink },
  selectedText: { fontWeight: '700' },
});
