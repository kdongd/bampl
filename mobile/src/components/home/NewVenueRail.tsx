import Feather from '@expo/vector-icons/Feather';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import type { VenueSummary } from '@/api/venues';
import { colors, screenPadding } from '@/theme';

/** 홈 "새로 등록된 매장" 가로 카드 줄. 사진 위에 하트는 두지 않는다. */
export function NewVenueRail({ venues }: { venues: VenueSummary[] }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
      {venues.map((venue) => (
        <View key={venue.id} style={styles.tile} accessible accessibilityLabel={`${venue.name}, ${venue.region}`}>
          <View style={styles.photo}>
            <Feather name="image" size={24} color={colors.muted} />
          </View>
          <Text numberOfLines={1} style={styles.name}>
            {venue.name}
          </Text>
          <Text numberOfLines={1} style={styles.meta}>
            {venue.region} · {venue.categoryLabel}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  rail: { paddingHorizontal: screenPadding, paddingTop: 8, gap: 10, alignItems: 'flex-start' },
  tile: { width: 75, alignItems: 'center' },
  photo: {
    width: 68,
    height: 68,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.panel,
  },
  name: { width: '100%', marginTop: 6, textAlign: 'center', lineHeight: 17, fontSize: 13, fontWeight: '700', color: colors.ink },
  meta: { width: '100%', marginTop: 2, textAlign: 'center', lineHeight: 16, fontSize: 12, color: colors.muted },
});
