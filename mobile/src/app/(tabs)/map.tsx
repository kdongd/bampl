import Feather from '@expo/vector-icons/Feather';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { getVenues } from '@/api/venues';
import { NaverMap } from '@/components/map/NaverMap';
import type { MapPin } from '@/components/map/pin';
import { EmptyView, ErrorView } from '@/components/StateView';
import { Touchable } from '@/components/Touchable';
import { FilterBar } from '@/components/venue/FilterBar';
import { toVenueQuery } from '@/components/venue/filters';
import { VenueRow } from '@/components/venue/VenueRow';
import { useMapStartLocation } from '@/hooks/useMapStartLocation';
import { useVenueSearch } from '@/state/VenueSearch';
import { colors, screenPadding } from '@/theme';

const CLIENT_ID = process.env.EXPO_PUBLIC_NAVER_MAP_CLIENT_ID;

/** 지도에 한 번에 올리는 매장 수 */
const MAX_PINS = 100;

/**
 * 지도 탭: 매장 탐색과 같은 필터로 고른 매장을 핀으로 보여 준다.
 * 핀을 누르면 아래에 그 매장 카드가 뜬다.
 */
export default function MapScreen() {
  const { filters, setFilters, keyword, location, toggleLocation } = useVenueSearch();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [authFailed, setAuthFailed] = useState(false);

  const query = toVenueQuery(filters, keyword, location);
  const venues = useQuery({
    queryKey: ['venues', 'map', query],
    queryFn: () => getVenues({ ...query, size: MAX_PINS }),
  });

  const located = useMemo(
    () => (venues.data?.venues ?? []).filter((venue) => venue.latitude !== null && venue.longitude !== null),
    [venues.data],
  );
  const pins = useMemo<MapPin[]>(
    () => located.map((venue) => ({
        id: venue.id,
        name: venue.name,
        category: venue.category,
        latitude: venue.latitude!,
        longitude: venue.longitude!,
      })),
    [located],
  );
  // 위치 값이 그대로면 같은 객체를 넘겨서 지도가 다시 움직이지 않게 한다
  const myLatitude = location.state === 'on' ? location.latitude : null;
  const myLongitude = location.state === 'on' ? location.longitude : null;
  const filterLocation = useMemo(
    () => (myLatitude !== null && myLongitude !== null ? { latitude: myLatitude, longitude: myLongitude } : null),
    [myLatitude, myLongitude],
  );
  // 가까운 순을 켰으면 그 위치, 아니면 지도를 열 때 가져온 위치
  const startLocation = useMapStartLocation();
  const myLocation = filterLocation ?? startLocation;
  const selected = located.find((venue) => venue.id === selectedId) ?? null;
  const onAuthFailure = useCallback(() => setAuthFailed(true), []);

  return (
    <View style={styles.screen}>
      <View style={styles.filterRow}>
        <View style={styles.filters}>
          <FilterBar filters={filters} onChange={setFilters} location={location} onToggleLocation={toggleLocation} />
        </View>
        <Touchable label="목록으로 보기" onPress={() => router.navigate('/')} style={styles.listButton}>
          <Feather name="list" size={15} color={colors.ink} />
          <Text style={styles.listText}>목록</Text>
        </Touchable>
      </View>

      <View style={styles.map}>
        {!CLIENT_ID ? (
          <EmptyView message="지도 키(EXPO_PUBLIC_NAVER_MAP_CLIENT_ID)를 설정하면 지도가 보여요." />
        ) : authFailed ? (
          <EmptyView message="지도를 불러오지 못했어요. 지도 키와 등록한 주소를 확인해 주세요." />
        ) : venues.isError ? (
          <ErrorView message="매장 정보를 불러오지 못했어요." onRetry={() => venues.refetch()} />
        ) : (
          <NaverMap
            clientId={CLIENT_ID}
            pins={pins}
            selectedId={selected?.id ?? null}
            myLocation={myLocation}
            onSelect={setSelectedId}
            onAuthFailure={onAuthFailure}
          />
        )}
      </View>

      <View style={styles.card}>
        {selected ? (
          <VenueRow venue={selected} />
        ) : (
          <Text style={styles.hint}>
            {venues.isPending
              ? '매장을 불러오는 중이에요.'
              : pins.length
                ? `매장 ${pins.length}곳 · 핀을 누르면 매장 정보가 보여요.`
                : '이 조건에 맞는 매장이 없어요.'}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  filterRow: { flexDirection: 'row', alignItems: 'center' },
  filters: { flex: 1, minWidth: 0 },
  listButton: {
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginRight: screenPadding,
    paddingHorizontal: 12,
    borderRadius: 17,
    backgroundColor: colors.panel,
  },
  listText: { fontSize: 13, fontWeight: '600', color: colors.ink },
  map: { flex: 1, backgroundColor: colors.panel },
  card: { paddingHorizontal: screenPadding, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  hint: { paddingVertical: 16, fontSize: 14, color: colors.muted },
});
