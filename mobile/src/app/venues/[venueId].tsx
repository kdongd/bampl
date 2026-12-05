import Feather from '@expo/vector-icons/Feather';
import { useQuery } from '@tanstack/react-query';
import * as Linking from 'expo-linking';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { ApiError } from '@/api/client';
import { getVenue, type VenueDetail } from '@/api/venues';
import { BackHeader } from '@/components/Headers';
import { RefreshableScroll } from '@/components/RefreshableScroll';
import { EmptyView, ErrorView, LoadingView } from '@/components/StateView';
import { Touchable } from '@/components/Touchable';
import { VenuePhoto } from '@/components/venue/VenuePhoto';
import { closedDateText, hourNoteText, hourText, openStatusText, priceAmountText, venueMetaText } from '@/format/venue';
import { colors, screenPadding, typography } from '@/theme';

/** 매장 상세: 사진 · 영업 상태 · 상단 버튼 · 가격 · 영업시간 · 앞으로 2주 휴무 */
export default function VenueDetailScreen() {
  const { venueId } = useLocalSearchParams<{ venueId: string }>();
  const id = Number(venueId);
  const venue = useQuery({ queryKey: ['venues', 'detail', id], queryFn: () => getVenue(id), enabled: Number.isInteger(id) });

  const notFound = !Number.isInteger(id) || (venue.error instanceof ApiError && venue.error.status === 404);

  return (
    <View style={styles.screen}>
      <BackHeader title={venue.data?.name ?? '매장'} />
      {notFound ? (
        <EmptyView message="지금은 볼 수 없는 매장이에요." />
      ) : venue.isPending ? (
        <LoadingView />
      ) : venue.isError ? (
        <ErrorView message="매장 정보를 불러오지 못했어요." onRetry={() => venue.refetch()} />
      ) : (
        <RefreshableScroll
          refreshing={venue.isRefetching}
          onRefresh={() => venue.refetch()}
          contentContainerStyle={styles.content}>
          <Detail venue={venue.data} />
        </RefreshableScroll>
      )}
    </View>
  );
}

function Detail({ venue }: { venue: VenueDetail }) {
  const status = openStatusText(venue.openStatus);
  const isOpen = venue.openStatus?.status === 'OPEN';
  const isClub = venue.category === 'CLUB';

  return (
    <>
      <PhotoPager urls={venue.photoUrls} />

      <View style={styles.pad}>
        <Text style={styles.meta}>{venueMetaText(venue)}</Text>
        <Text style={styles.name}>{venue.name}</Text>
        {status && <Text style={[styles.status, isOpen && styles.open]}>{status}</Text>}
        <Text style={styles.address}>{venue.address}</Text>
        {venue.moods.length > 0 && <Text style={styles.moods}>{venue.moods.join('  ·  ')}</Text>}

        <View style={styles.actions}>
          <Action icon="navigation" label="길찾기" onPress={() => openDirections(venue)} />
          {venue.bookingUrl && (
            <Action
              icon={isClub ? 'credit-card' : 'calendar'}
              label={isClub ? '입장권 예매' : '좌석 예약'}
              onPress={() => void Linking.openURL(venue.bookingUrl!)}
            />
          )}
          {venue.contactUrl && (
            <Action icon="message-circle" label="카톡으로 문의" onPress={() => void Linking.openURL(venue.contactUrl!)} />
          )}
        </View>

        <Text accessibilityRole="header" style={styles.section}>
          가격
        </Text>
        {venue.prices.length ? (
          venue.prices.map((price, index) => (
            <View key={index} style={styles.line}>
              <Text style={typography.body}>
                {price.item} {price.unit}
              </Text>
              <Text style={typography.body}>{priceAmountText(price)}</Text>
            </View>
          ))
        ) : (
          <Text style={styles.none}>가격 미등록</Text>
        )}

        <Text accessibilityRole="header" style={styles.section}>
          영업시간
        </Text>
        {venue.hours.length ? (
          venue.hours.map((hour, index) => (
            <View key={index} style={styles.hour}>
              <Text style={typography.body}>{hourText(hour)}</Text>
              {hourNoteText(hour) && <Text style={styles.meta}>{hourNoteText(hour)}</Text>}
            </View>
          ))
        ) : (
          <Text style={styles.none}>영업시간 미등록</Text>
        )}

        {venue.closedDates.length > 0 && (
          <>
            <Text accessibilityRole="header" style={styles.section}>
              앞으로 2주 휴무
            </Text>
            <Text style={typography.body}>{venue.closedDates.map(closedDateText).join(', ')}</Text>
          </>
        )}
      </View>
    </>
  );
}

/** 사진 넘기기. 사진이 없으면 회색 칸 하나. */
function PhotoPager({ urls }: { urls: string[] }) {
  const { width } = useWindowDimensions();
  const height = Math.round(width * 0.62);
  const [page, setPage] = useState(0);

  if (urls.length === 0) return <VenuePhoto uri={null} iconSize={34} style={{ width, height }} />;

  return (
    <View>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={(event) => setPage(Math.round(event.nativeEvent.contentOffset.x / width))}>
        {urls.map((url) => (
          <VenuePhoto key={url} uri={url} style={{ width, height }} />
        ))}
      </ScrollView>
      {urls.length > 1 && (
        <View style={styles.pageBadge}>
          <Text style={styles.pageText}>
            {page + 1} / {urls.length}
          </Text>
        </View>
      )}
    </View>
  );
}

function Action({ icon, label, onPress }: { icon: keyof typeof Feather.glyphMap; label: string; onPress: () => void }) {
  return (
    <Touchable label={label} role="link" onPress={onPress} style={styles.action}>
      <Feather name={icon} size={18} color={colors.ink} />
      <Text numberOfLines={1} style={styles.actionText}>
        {label}
      </Text>
    </Touchable>
  );
}

/** 네이버 지도에서 매장 위치를 연다. 위치가 없으면 주소로 검색한다. */
function openDirections(venue: VenueDetail) {
  const query = encodeURIComponent(`${venue.name} ${venue.address}`);
  void Linking.openURL(`https://map.naver.com/p/search/${query}`);
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 40 },
  pad: { paddingHorizontal: screenPadding, paddingTop: 16 },
  meta: { fontSize: 13, color: colors.muted },
  name: { marginTop: 4, fontSize: 24, fontWeight: '800', letterSpacing: -0.7, color: colors.ink },
  status: { marginTop: 8, fontSize: 15, color: colors.muted },
  open: { color: colors.ink, fontWeight: '700' },
  address: { marginTop: 4, fontSize: 14, color: colors.muted },
  moods: { marginTop: 8, fontSize: 14, color: colors.ink },
  actions: { flexDirection: 'row', gap: 8, marginTop: 16 },
  action: {
    flex: 1,
    minHeight: 60,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 4,
    borderRadius: 12,
    backgroundColor: colors.panel,
  },
  actionText: { fontSize: 13, fontWeight: '600', color: colors.ink },
  section: { marginTop: 24, marginBottom: 6, fontSize: 19, fontWeight: '700', color: colors.ink },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  hour: { marginBottom: 4 },
  none: { fontSize: 14, color: colors.muted },
  pageBadge: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 11,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  pageText: { fontSize: 12, fontWeight: '600', color: '#FFFFFF' },
});
