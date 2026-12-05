import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import type { VenueSummary } from '@/api/venues';
import { Touchable } from '@/components/Touchable';
import { mainPriceText, openStatusText, venueMetaText } from '@/format/venue';
import { useText } from '@/i18n';
import { useVenueSave } from '@/hooks/useVenueSave';
import { colors } from '@/theme';

import { VenuePhoto } from './VenuePhoto';

type Props = {
  venue: VenueSummary;
  /** 사진 왼쪽 위 작은 표시 (예: "NEW") */
  badge?: string;
  width: number;
};

/** 2열 목록 칸: 큰 정사각형 사진(오른쪽 위 세이브) · 업종 · 동네 · 이름 · 가격 · 영업 상태 */
export function VenueCard({ venue, badge, width }: Props) {
  const { saved, toggleSave } = useVenueSave(venue);
  const t = useText().venue;
  const status = openStatusText(t.format, venue.openStatus);
  const isOpen = venue.openStatus?.status === 'OPEN';

  // 세이브 버튼은 카드(누르면 상세) 안에 넣지 않고 위에 겹친다 — 버튼 안에 버튼을 두지 않으려고
  return (
    <View style={{ width }}>
      <Touchable label={t.details(venue.name)} onPress={() => router.push(`/venues/${venue.id}`)}>
        <VenuePhoto uri={venue.thumbnailUrl} style={styles.photo} iconSize={28} />
        {badge && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge}</Text>
          </View>
        )}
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
      <Touchable
        label={saved ? t.unsaveVenue(venue.name) : t.saveVenue(venue.name)}
        selected={saved}
        onPress={toggleSave}
        style={styles.save}>
        <View style={[styles.saveCircle, saved && styles.saveCircleOn]}>
          <Feather name="bookmark" size={15} color={saved ? colors.onAccent : colors.ink} />
        </View>
      </Touchable>
    </View>
  );
}

const styles = StyleSheet.create({
  photo: { width: '100%', aspectRatio: 1, borderRadius: 12 },
  badge: {
    position: 'absolute',
    top: 8,
    left: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: colors.accent,
  },
  badgeText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.4, color: colors.onAccent },
  /** 누르는 칸은 44, 보이는 동그라미는 30 */
  save: { position: 'absolute', top: 0, right: 0, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  saveCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.onPhotoButton,
  },
  saveCircleOn: { backgroundColor: colors.accent },
  text: { paddingTop: 8, gap: 2 },
  meta: { fontSize: 13, color: colors.muted },
  name: { fontSize: 15, fontWeight: '700', color: colors.ink },
  price: { fontSize: 14, color: colors.ink },
  status: { fontSize: 13, color: colors.muted },
  open: { color: colors.ink, fontWeight: '600' },
});
