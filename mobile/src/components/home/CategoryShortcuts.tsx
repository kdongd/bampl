import { StyleSheet, Text, View } from 'react-native';

import type { VenueCategory } from '@/api/venues';
import { Touchable } from '@/components/Touchable';
import { colors } from '@/theme';

/** 홈에 보이는 업종 4개 — 순서 그대로 화면에 놓인다. */
export const CATEGORY_SHORTCUTS: { category: VenueCategory; label: string; symbol: string }[] = [
  { category: 'CLUB', label: '클럽', symbol: '🪩' },
  { category: 'LOUNGE_BAR', label: '라운지바', symbol: '🛋️' },
  { category: 'BAR', label: '칵테일바', symbol: '🍸' },
  { category: 'SOLO_BAR', label: '혼술바', symbol: '🪑' },
];

type Props = { onSelect?: (category: VenueCategory) => void };

/** 그림 + 글자 업종 바로가기 */
export function CategoryShortcuts({ onSelect }: Props) {
  return (
    <View style={styles.row}>
      {CATEGORY_SHORTCUTS.map(({ category, label, symbol }) => (
        <Touchable key={category} label={label} onPress={() => onSelect?.(category)} style={styles.item}>
          <Text style={styles.symbol}>{symbol}</Text>
          <Text style={styles.label}>{label}</Text>
        </Touchable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', paddingHorizontal: 12, marginBottom: 16 },
  item: { flex: 1, alignItems: 'center', paddingVertical: 5, gap: 4 },
  symbol: { fontSize: 37 },
  label: { fontSize: 13, fontWeight: '600', color: colors.ink },
});
