import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import type { VenueSummary } from '@/api/venues';
import { Touchable } from '@/components/Touchable';
import { mainPriceText, openStatusText, venueMetaText } from '@/format/venue';
import { useText } from '@/i18n';
import { colors } from '@/theme';

import { VenuePhoto } from './VenuePhoto';

/** 목록 한 줄: 대표 사진 · 업종 · 동네 · 이름 · 가격 · 영업 상태 */
export function VenueRow({ venue }: { venue: VenueSummary }) {
  const t = useText().venue;
  const status = openStatusText(t.format, venue.openStatus);
  const isOpen = venue.openStatus?.status === 'OPEN';

  return (
    <Touchable
      label={t.details(venue.name)}
      onPress={() => router.push(`/venues/${venue.id}`)}
      style={styles.row}>
      <VenuePhoto uri={venue.thumbnailUrl} style={styles.thumb} />
      <View style={styles.text}>
        <Text numberOfLines={1} style={styles.meta}>
          {venueMetaText(venue)}
        </Text>
        <Text numberOfLines={1} style={styles.name}>
          {venue.name}
        </Text>
        <Text numberOfLines={1} style={styles.price}>
          {mainPriceText(t.format, venue.prices)}
        </Text>
        {status && (
          <Text numberOfLines={1} style={[styles.status, isOpen && styles.open]}>
            {status}
          </Text>
        )}
      </View>
    </Touchable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  thumb: { width: 72, height: 72, borderRadius: 8 },
  text: { flex: 1, gap: 3 },
  meta: { fontSize: 12, color: colors.muted },
  name: { fontSize: 16, fontWeight: '700', color: colors.ink },
  price: { fontSize: 14, color: colors.ink },
  status: { fontSize: 12, color: colors.muted },
  open: { color: colors.ink, fontWeight: '600' },
});
