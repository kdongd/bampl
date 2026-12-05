import { StyleSheet, Text, View } from 'react-native';

import type { Price } from '@/api/venues';
import { VenuePhoto } from '@/components/venue/VenuePhoto';
import { priceAmountText } from '@/format/venue';
import { useText } from '@/i18n';
import { colors } from '@/theme';

/** 메뉴 한 줄: 정사각형 사진 · 이름 · 단위 · 가격 */
export function MenuRow({ price }: { price: Price }) {
  const t = useText().venue;
  return (
    <View style={styles.row}>
      <VenuePhoto uri={price.photoUrl} iconSize={20} style={styles.photo} />
      <View style={styles.body}>
        <Text numberOfLines={1} style={styles.item}>
          {price.item}
        </Text>
        <Text style={styles.unit}>{price.unit}</Text>
      </View>
      <Text style={styles.amount}>{priceAmountText(t.format, price)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  photo: { width: 64, height: 64, borderRadius: 10 },
  body: { flex: 1, gap: 2 },
  item: { fontSize: 15, fontWeight: '600', color: colors.ink },
  unit: { fontSize: 13, color: colors.muted },
  amount: { fontSize: 15, fontWeight: '700', color: colors.ink },
});
