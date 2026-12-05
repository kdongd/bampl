import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Touchable } from '@/components/Touchable';
import { VenuePhoto } from '@/components/venue/VenuePhoto';
import type { RecentVenue } from '@/state/recentVenues';
import { colors } from '@/theme';

/** 최근 본 매장 한 칸: 사진 · 이름 · 동네 · 업종. 누르면 매장 상세 */
export function RecentVenueCard({ venue, width }: { venue: RecentVenue; width: number }) {
  return (
    <Touchable label={`${venue.name} 상세`} onPress={() => router.push(`/venues/${venue.id}`)} style={{ width }}>
      <VenuePhoto uri={venue.thumbnailUrl} style={styles.photo} />
      <View style={styles.text}>
        <Text numberOfLines={1} style={styles.name}>
          {venue.name}
        </Text>
        <Text numberOfLines={1} style={styles.meta}>
          {venue.neighborhood.name} · {venue.categoryLabel}
        </Text>
      </View>
    </Touchable>
  );
}

const styles = StyleSheet.create({
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: 10 },
  text: { paddingTop: 7, gap: 2 },
  name: { fontSize: 14, fontWeight: '700', color: colors.ink },
  meta: { fontSize: 12, color: colors.muted },
});
