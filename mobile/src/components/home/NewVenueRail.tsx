import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text } from 'react-native';

import type { VenueSummary } from '@/api/venues';
import { Touchable } from '@/components/Touchable';
import { useText } from '@/i18n';
import { VenuePhoto } from '@/components/venue/VenuePhoto';
import { colors, screenPadding } from '@/theme';

/** 홈 매장 가로 카드 줄 (지금 영업 중). 사진 위에 하트는 두지 않는다. */
export function NewVenueRail({ venues }: { venues: VenueSummary[] }) {
  const t = useText().home;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
      {venues.map((venue) => (
        <Touchable
          key={venue.id}
          label={t.detail(venue.name)}
          onPress={() => router.push(`/venues/${venue.id}`)}
          style={styles.tile}>
          <VenuePhoto uri={venue.thumbnailUrl} style={styles.photo} />
          <Text numberOfLines={1} style={styles.name}>
            {venue.name}
          </Text>
          <Text numberOfLines={1} style={styles.meta}>
            {venue.neighborhood.name} · {venue.categoryLabel}
          </Text>
        </Touchable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  rail: { paddingHorizontal: screenPadding, paddingTop: 8, gap: 10, alignItems: 'flex-start' },
  tile: { width: 75, alignItems: 'center' },
  photo: { width: 68, height: 68, borderRadius: 8 },
  name: { width: '100%', marginTop: 6, textAlign: 'center', lineHeight: 17, fontSize: 13, fontWeight: '700', color: colors.ink },
  meta: { width: '100%', marginTop: 2, textAlign: 'center', lineHeight: 16, fontSize: 12, color: colors.muted },
});
