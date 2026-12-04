import { Image, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native';

import type { VenueCategory } from '@/api/venues';
import { Touchable } from '@/components/Touchable';
import { colors } from '@/theme';

/**
 * 홈에 보이는 업종 4개 — 순서 그대로 화면에 놓인다.
 * 그림: 크롬 메탈 3D 아이콘 (512px 투명 PNG) — 폰 종류와 상관없이 같은 그림으로 보이도록 파일로 넣었다.
 */
export const CATEGORY_SHORTCUTS: { category: VenueCategory; label: string; image: ImageSourcePropType }[] = [
  { category: 'CLUB', label: '클럽', image: require('@/../assets/images/categories/club.png') },
  { category: 'LOUNGE_BAR', label: '라운지바', image: require('@/../assets/images/categories/lounge-bar.png') },
  { category: 'BAR', label: '칵테일바', image: require('@/../assets/images/categories/cocktail-bar.png') },
  { category: 'SOLO_BAR', label: '혼술바', image: require('@/../assets/images/categories/solo-bar.png') },
];

type Props = { onSelect?: (category: VenueCategory) => void };

/** 그림 + 글자 업종 바로가기 */
export function CategoryShortcuts({ onSelect }: Props) {
  return (
    <View style={styles.row}>
      {CATEGORY_SHORTCUTS.map(({ category, label, image }) => (
        <Touchable key={category} label={label} onPress={() => onSelect?.(category)} style={styles.item}>
          <Image source={image} style={styles.image} accessibilityIgnoresInvertColors />
          <Text style={styles.label}>{label}</Text>
        </Touchable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', paddingHorizontal: 12, marginBottom: 16 },
  item: { flex: 1, alignItems: 'center', paddingVertical: 5, gap: 6 },
  image: { width: 60, height: 60 },
  label: { fontSize: 13, fontWeight: '600', color: colors.ink },
});
