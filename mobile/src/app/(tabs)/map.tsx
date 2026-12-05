import Feather from '@expo/vector-icons/Feather';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { getVenues } from '@/api/venues';
import { MapSheet, visibleHeight, type SheetLevel } from '@/components/map/MapSheet';
import { NaverMap } from '@/components/map/NaverMap';
import { distanceMeters, startView, type MapPin } from '@/components/map/pin';
import { SearchButton } from '@/components/SearchButton';
import { EmptyView, ErrorView } from '@/components/StateView';
import { Touchable } from '@/components/Touchable';
import { FilterBar } from '@/components/venue/FilterBar';
import { toVenueQuery } from '@/components/venue/filters';
import { VenueRow } from '@/components/venue/VenueRow';
import { useHeading } from '@/hooks/useHeading';
import { useMapStartLocation } from '@/hooks/useMapStartLocation';
import { useText } from '@/i18n';
import { useVenueSearch } from '@/state/VenueSearch';
import { colors, screenPadding } from '@/theme';

const CLIENT_ID = process.env.EXPO_PUBLIC_NAVER_MAP_CLIENT_ID;

/** 시트를 가장 낮췄을 때 보이는 높이: 손잡이와 제목 / 고른 매장 카드까지 */
const PEEK = 64;
const SELECTED_PEEK = 200;

/** 지도에 한 번에 올리는 매장 수 */
const MAX_PINS = 100;

/**
 * 지도 탭: 매장 탐색과 같은 필터로 고른 매장을 핀으로 보여 준다.
 * 핀을 누르면 아래에 그 매장 카드가 뜬다.
 */
export default function MapScreen() {
  const t = useText().venue;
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
  const { location: startLocation, locate } = useMapStartLocation();
  const myLocation = filterLocation ?? startLocation;
  const heading = useHeading(myLocation !== null);
  const selected = located.find((venue) => venue.id === selectedId) ?? null;

  // 시트 목록은 지도 첫 화면 가운데(내 위치 또는 매장이 몰린 곳)에서 가까운 순
  const sheetVenues = useMemo(() => {
    const { center } = startView(pins, myLocation);
    return [...located].sort(
      (a, b) =>
        distanceMeters(center, { latitude: a.latitude!, longitude: a.longitude! }) -
        distanceMeters(center, { latitude: b.latitude!, longitude: b.longitude! }),
    );
  }, [located, pins, myLocation]);

  // 아래 시트: 처음엔 절반, 핀을 고르면 매장 카드만 보이게 낮추고, 닫으면 다시 절반
  const [areaHeight, setAreaHeight] = useState(0);
  const [sheetLevel, setSheetLevel] = useState<SheetLevel>('middle');
  const selectVenue = useCallback((id: number) => {
    setSelectedId(id);
    setSheetLevel('peek');
  }, []);
  const clearSelection = () => {
    setSelectedId(null);
    setSheetLevel('middle');
  };

  const [recenter, setRecenter] = useState(0);
  // 내 위치 버튼: 처음 화면으로 돌아가고, 위치를 아직 모르면 다시 가져온다
  const goToMyLocation = () => {
    setSelectedId(null);
    setSheetLevel('peek');
    setRecenter((count) => count + 1);
    if (!myLocation) void locate();
  };
  const onAuthFailure = useCallback(() => setAuthFailed(true), []);

  return (
    <View style={styles.screen}>
      <SearchButton style={styles.search} />
      <View style={styles.filterRow}>
        <View style={styles.filters}>
          <FilterBar filters={filters} onChange={setFilters} location={location} onToggleLocation={toggleLocation} />
        </View>
        <Touchable label={t.map.showList} onPress={() => router.navigate('/')} style={styles.listButton}>
          <Feather name="list" size={15} color={colors.ink} />
          <Text style={styles.listText}>{t.map.list}</Text>
        </Touchable>
      </View>

      <View style={styles.map} onLayout={(event) => setAreaHeight(event.nativeEvent.layout.height)}>
        {!CLIENT_ID ? (
          <EmptyView message={t.map.noKey} />
        ) : authFailed ? (
          <EmptyView message={t.map.authFailed} />
        ) : venues.isError ? (
          <ErrorView message={t.loadError} onRetry={() => venues.refetch()} />
        ) : (
          <NaverMap
            clientId={CLIENT_ID}
            pins={pins}
            selectedId={selected?.id ?? null}
            myLocation={myLocation}
            heading={heading}
            recenter={recenter}
            onSelect={selectVenue}
            onAuthFailure={onAuthFailure}
          />
        )}

        {areaHeight > 0 && (
          <MapSheet
            areaHeight={areaHeight}
            peekHeight={selected ? SELECTED_PEEK : PEEK}
            level={sheetLevel}
            onLevelChange={setSheetLevel}
            floating={
              <Touchable label={t.map.myLocation} onPress={goToMyLocation} style={styles.myLocation}>
                <Feather name="crosshair" size={20} color={myLocation ? colors.myLocation : colors.ink} />
              </Touchable>
            }
            header={
              selected ? (
                <View style={styles.sheetHead}>
                  <Text style={styles.sheetTitle}>{t.map.venueInfo}</Text>
                  <Touchable label={t.map.backToList} onPress={clearSelection} style={styles.close}>
                    <Feather name="x" size={20} color={colors.ink} />
                  </Touchable>
                </View>
              ) : (
                <View style={styles.sheetHead}>
                  <Text style={styles.sheetTitle}>
                    {venues.isPending ? t.map.loading : t.map.count(located.length)}
                  </Text>
                </View>
              )
            }>
            {selected ? (
              <View style={styles.selected}>
                <VenueRow venue={selected} />
              </View>
            ) : (
              <FlatList
                data={sheetVenues}
                keyExtractor={(venue) => String(venue.id)}
                renderItem={({ item }) => <VenueRow venue={item} />}
                ListEmptyComponent={
                  venues.isPending ? undefined : <Text style={styles.hint}>{t.noMatch}</Text>
                }
                // 시트가 다 올라가지 않았을 때도 마지막 매장까지 보이게, 화면 밖으로 내려간 만큼 아래 여백을 둔다
                contentContainerStyle={{
                  paddingHorizontal: screenPadding,
                  paddingBottom: areaHeight - visibleHeight(sheetLevel, areaHeight, PEEK) + 24,
                }}
              />
            )}
          </MapSheet>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  search: { marginHorizontal: screenPadding, marginTop: 2, marginBottom: 2 },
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
  myLocation: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 1 },
    elevation: 4,
  },
  sheetHead: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: screenPadding,
    paddingBottom: 8,
  },
  sheetTitle: { fontSize: 16, fontWeight: '700', color: colors.ink },
  close: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', marginRight: -8 },
  selected: { paddingHorizontal: screenPadding },
  hint: { paddingVertical: 16, fontSize: 14, color: colors.muted },
});
