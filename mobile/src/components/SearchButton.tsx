import Feather from '@expo/vector-icons/Feather';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { useVenueSearch } from '@/state/VenueSearch';
import { colors, headerGradient, touchSize } from '@/theme';

import { Touchable } from './Touchable';

/**
 * 메인 · 지도 맨 위 검색칸. 누르면 검색 화면이 열린다 (여기서 바로 글자를 쓰지 않는다).
 * 찾는 말이 있으면 그 말과 지우기 버튼을 보여 준다.
 */
export function SearchButton({ style }: { style?: StyleProp<ViewStyle> }) {
  const { keyword, setKeyword } = useVenueSearch();

  return (
    <View style={[styles.box, style]}>
      <LinearGradient pointerEvents="none" colors={headerGradient} style={StyleSheet.absoluteFill} />
      <Touchable
        label={keyword ? `검색어 ${keyword}, 검색 화면 열기` : '매장 검색'}
        onPress={() => router.push('/search')}
        style={styles.open}>
        <Feather name="search" size={16} color={colors.icon} />
        <Text numberOfLines={1} style={[styles.text, !keyword && styles.placeholder]}>
          {keyword || '매장명, 동네, 업종 검색'}
        </Text>
      </Touchable>
      {!!keyword && (
        <Touchable label="검색어 지우기" onPress={() => setKeyword('')} style={styles.clear}>
          <Feather name="x-circle" size={16} color={colors.placeholder} />
        </Touchable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    height: touchSize,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: touchSize / 2,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.outline,
    overflow: 'hidden',
  },
  open: { flex: 1, minWidth: 0, height: touchSize, flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 12 },
  text: { flex: 1, minWidth: 0, fontSize: 14, color: colors.icon },
  placeholder: { color: colors.placeholder },
  clear: { width: 40, height: touchSize, alignItems: 'center', justifyContent: 'center' },
});
