import SimpleLineIcons from '@expo/vector-icons/SimpleLineIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { SearchButton } from '@/components/SearchButton';
import { Touchable } from '@/components/Touchable';
import { colors, headerGradient, screenPadding, touchSize } from '@/theme';

type Props = {
  onOpenMenu: () => void;
  onOpenNotifications: () => void;
  onOpenSaved: () => void;
};

/** 홈 맨 위: 왼쪽 검색칸(누르면 검색 화면), 오른쪽 메뉴 · 알림 · 세이브 묶음 (로고 없음) */
export function HomeHeader({ onOpenMenu, onOpenNotifications, onOpenSaved }: Props) {
  return (
    <View style={styles.header}>
      <SearchButton style={styles.search} />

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
  search: { flex: 1, minWidth: 0 },
  actions: { ...pill, width: '41.3%', minWidth: 132 },
  action: { flex: 1, minHeight: touchSize, alignItems: 'center', justifyContent: 'center' },
});
