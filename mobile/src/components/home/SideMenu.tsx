import Feather from '@expo/vector-icons/Feather';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Touchable } from '@/components/Touchable';
import { useText } from '@/i18n';
import { colors, screenPadding, touchSize, typography } from '@/theme';

export type MenuItem = { key: string; label: string; onPress: () => void };

type Props = { open: boolean; items: MenuItem[]; onClose: () => void };

/** 홈 ☰ 를 누르면 오른쪽에서 열리는 메뉴 */
export function SideMenu({ open, items, onClose }: Props) {
  const t = useText().home.sideMenu;
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.shade}>
        <Pressable accessibilityLabel={t.close} onPress={onClose} style={StyleSheet.absoluteFill} />
        <SafeAreaView style={styles.panel} accessibilityViewIsModal>
          <View style={styles.head}>
            <Text style={typography.title}>{t.title}</Text>
            <Touchable label={t.close} onPress={onClose} style={styles.close}>
              <Feather name="x" size={22} color={colors.ink} />
            </Touchable>
          </View>
          {items.map((item) => (
            <Touchable
              key={item.key}
              label={item.label}
              onPress={() => {
                onClose();
                item.onPress();
              }}
              style={styles.item}>
              <Text style={typography.body}>{item.label}</Text>
            </Touchable>
          ))}
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  shade: { flex: 1, alignItems: 'flex-end', backgroundColor: colors.shade },
  panel: { height: '100%', width: '76%', maxWidth: 270, paddingHorizontal: screenPadding, backgroundColor: colors.background },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  close: { width: touchSize, height: touchSize, alignItems: 'center', justifyContent: 'center' },
  item: { minHeight: 48, justifyContent: 'center' },
});
