import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import type { HotPlace, VenueSummary } from '@/api/venues';
import { Touchable } from '@/components/Touchable';
import { useText, type Text as TextGroups } from '@/i18n';
import { VenuePhoto } from '@/components/venue/VenuePhoto';
import { colors, screenPadding } from '@/theme';

const metaText = (place: HotPlace, t: TextGroups['home']) =>
  `${place.venue.neighborhood.name} · ${place.venue.categoryLabel} · ${t.monthlySaves(place.monthlySaves)}`;

type Row = { venue: VenueSummary; meta: string; rank?: number };

/** 매장 한 줄씩: (순위) · 사진 · 이름 · 설명. 홈 메인 아래 칸이 쓴다 */
function VenueRows({ rows }: { rows: Row[] }) {
  const t = useText().home;
  return (
    <View style={styles.list}>
      {rows.map(({ venue, meta, rank }) => (
        <Touchable
          key={venue.id}
          label={t.detail(`${rank ? `${t.rank(rank)} ` : ''}${venue.name}`)}
          onPress={() => router.push(`/venues/${venue.id}`)}
          style={styles.row}>
          {rank !== undefined && <Text style={styles.rank}>{rank}</Text>}
          <VenuePhoto uri={venue.thumbnailUrl} style={styles.rowPhoto} />
          <View style={styles.rowText}>
            <Text numberOfLines={1} style={styles.rowName}>
              {venue.name}
            </Text>
            <Text numberOfLines={1} style={styles.meta}>
              {meta}
            </Text>
          </View>
        </Touchable>
      ))}
    </View>
  );
}

/** 이달의 밤플 순위 줄 (추천 탭 아래 칸) */
export function HotPlaceList({ places }: { places: HotPlace[] }) {
  const t = useText().home;
  return <VenueRows rows={places.map((place) => ({ venue: place.venue, meta: metaText(place, t), rank: place.rank }))} />;
}

/**
 * 밤플 PICK 줄 (랭킹 탭 아래 칸 — 위 큰 카드가 이달의 밤플이라 겹치지 않게).
 * 순위 기준은 없지만 추천 탭의 이달의 밤플 줄과 모양을 맞추려고 1, 2, 3 번호를 붙인다.
 */
export function PickList({ venues }: { venues: VenueSummary[] }) {
  return (
    <VenueRows
      rows={venues.map((venue, i) => ({ venue, meta: `${venue.neighborhood.name} · ${venue.categoryLabel}`, rank: i + 1 }))}
    />
  );
}

const styles = StyleSheet.create({
  meta: { marginTop: 3, fontSize: 13, color: colors.muted },
  list: { paddingHorizontal: screenPadding },
  row: {
    minHeight: 84,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  rank: { width: 24, textAlign: 'center', fontSize: 20, fontWeight: '800', color: colors.ink },
  rowPhoto: { width: 64, height: 64, borderRadius: 10 },
  rowText: { flex: 1 },
  rowName: { fontSize: 16, fontWeight: '700', color: colors.ink },
});
