import Feather from '@expo/vector-icons/Feather';
import SimpleLineIcons from '@expo/vector-icons/SimpleLineIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, TextInput, View } from 'react-native';

import { Touchable } from '@/components/Touchable';
import { colors, headerGradient, screenPadding, touchSize } from '@/theme';

type Props = {
  query: string;
  onChangeQuery: (text: string) => void;
  onOpenMenu: () => void;
  onOpenNotifications: () => void;
  onOpenSaved: () => void;
};

/** 홈 맨 위: 왼쪽 검색창, 오른쪽 메뉴 · 알림 · 세이브 묶음 (로고 없음) */
export function HomeHeader({ query, onChangeQuery, onOpenMenu, onOpenNotifications, onOpenSaved }: Props) {
  return (
    <View style={styles.header}>
      <View style={styles.search}>
        <LinearGradient pointerEvents="none" colors={headerGradient} style={StyleSheet.absoluteFill} />
        <Feather name="search" size={16} color={colors.icon} />
        <TextInput
          accessibilityLabel="매장 검색"
          placeholder="매장명, 동네, 업종 검색"
          placeholderTextColor={colors.placeholder}
          value={query}
          onChangeText={onChangeQuery}
          returnKeyType="search"
          style={styles.input}
        />
      </View>

      <View style={styles.actions}>
        <LinearGradient pointerEvents="none" colors={headerGradient} style={StyleSheet.absoluteFill} />
        <Touchable label="전체 메뉴" onPress={onOpenMenu} style={styles.action}>
          <SimpleLineIcons name="menu" size={19} color={colors.icon} />
        </Touchable>
        <Touchable label="알림" onPress={onOpenNotifications} style={styles.action}>
          <SimpleLineIcons name="bell" size={22} color={colors.icon} />
        </Touchable>
        <Touchable label="세이브 목록 보기" onPress={onOpenSaved} style={styles.action}>
          <SimpleLineIcons name="heart" size={20} color={colors.icon} />
        </Touchable>
      </View>
    </View>
  );
}

const pill = {
  height: touchSize,
  borderRadius: touchSize / 2,
  borderWidth: StyleSheet.hairlineWidth,
  borderColor: colors.outline,
  overflow: 'hidden',
  flexDirection: 'row',
} as const;

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 48,
    paddingHorizontal: screenPadding,
    paddingVertical: 2,
  },
  search: { ...pill, flex: 1, minWidth: 0, alignItems: 'center', paddingHorizontal: 12, gap: 6 },
  input: { flex: 1, minWidth: 0, height: touchSize, paddingVertical: 0, fontSize: 14, color: colors.icon },
  actions: { ...pill, width: '41.3%', minWidth: 132 },
  action: { flex: 1, minHeight: touchSize, alignItems: 'center', justifyContent: 'center' },
});
