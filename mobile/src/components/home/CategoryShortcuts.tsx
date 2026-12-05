import { router } from 'expo-router';
import { Image, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native';

import { CATEGORIES, type VenueCategory } from '@/api/venues';
import { Touchable } from '@/components/Touchable';
import { colors } from '@/theme';

/**
 * 홈에 보이는 업종 4개 — 순서 그대로 화면에 놓인다.
 * 그림: 크롬 메탈 3D 아이콘 (512px 투명 PNG) — 폰 종류와 상관없이 같은 그림으로 보이도록 파일로 넣었다.
 */
const CATEGORY_IMAGES: Record<VenueCategory, ImageSourcePropType> = {
  CLUB: require('@/../assets/images/categories/club.png'),
  LOUNGE_BAR: require('@/../assets/images/categories/lounge-bar.png'),
  BAR: require('@/../assets/images/categories/cocktail-bar.png'),
  SOLO_BAR: require('@/../assets/images/categories/solo-bar.png'),
};

/** 그림 + 글자 업종 바로가기 — 누르면 그 업종 전용 목록으로 간다. */
export function CategoryShortcuts() {
  return (
    <View style={styles.row}>
      {CATEGORIES.map(({ category, label }) => (
        <Touchable
          key={category}
          label={label}
          onPress={() => router.push(`/categories/${category}`)}
          style={styles.item}>
          <Image source={CATEGORY_IMAGES[category]} style={styles.image} accessibilityIgnoresInvertColors />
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
