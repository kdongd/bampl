import Feather from '@expo/vector-icons/Feather';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { getVenues } from '@/api/venues';
import { RefreshableScroll } from '@/components/RefreshableScroll';
import { EmptyView, ErrorView, LoadingView } from '@/components/StateView';
import { Touchable } from '@/components/Touchable';
import { FilterBar } from '@/components/venue/FilterBar';
import { toVenueQuery } from '@/components/venue/filters';
import { VenueList } from '@/components/venue/VenueList';
import { useVenueSearch } from '@/state/VenueSearch';
import { colors, screenPadding, typography } from '@/theme';

import { CategoryShortcuts } from './CategoryShortcuts';
import { NewVenueRail } from './NewVenueRail';

/** 홈 상단 탭: 추천 · 랭킹 · 매장 탐색 */
export const HOME_PAGES = [
  { key: 'recommend', title: '추천' },
  { key: 'ranking', title: '랭킹' },
  { key: 'explore', title: '매장 탐색' },
] as const;

export type HomePageKey = (typeof HOME_PAGES)[number]['key'];

function SectionTitle({ children }: { children: string }) {
  return (
    <View style={styles.heading}>
      <Text accessibilityRole="header" style={typography.sectionTitle}>
        {children}
      </Text>
    </View>
  );
}

/** 추천: 업종 바로가기 + 새로 등록된 매장 (이달의 핫플 · 이번 주 행사는 각 기능에서 채운다) */
export function RecommendPage() {
  const venues = useQuery({ queryKey: ['venues', 'newest'], queryFn: () => getVenues({ size: 10 }) });

  return (
    <RefreshableScroll
      refreshing={venues.isRefetching}
      onRefresh={() => venues.refetch()}
      contentContainerStyle={styles.content}>
      <CategoryShortcuts />
      <SectionTitle>새로 등록된 매장</SectionTitle>
      {venues.isPending ? (
        <LoadingView />
      ) : venues.isError ? (
        <ErrorView message="매장 정보를 불러오지 못했어요." onRetry={() => venues.refetch()} />
      ) : venues.data.venues.length ? (
        <NewVenueRail venues={venues.data.venues} />
      ) : (
        <EmptyView message="아직 등록된 매장이 없어요." />
      )}
    </RefreshableScroll>
  );
}

/** 랭킹: 순위 기준 안내 (순위는 핫플 기능에서 채운다) */
export function RankingPage() {
  return (
    <RefreshableScroll refreshing={false} onRefresh={() => {}} contentContainerStyle={styles.content}>
      <View style={styles.heading}>
        <Text accessibilityRole="header" style={typography.title}>
          이달의 핫플
        </Text>
      </View>
      <Text style={styles.rule}>서울 · 이번 달 세이브 100개 이상 · 세이브 순위 1~5위</Text>
      <EmptyView message="이번 달 세이브 100개를 받은 서울 매장이 아직 없어요." />
    </RefreshableScroll>
  );
}

/** 매장 탐색: 필터 칩 + 목록. 검색창에 쓴 글자와 필터는 지도 탭과 같이 쓴다. */
export function ExplorePage() {
  const { filters, setFilters, keyword, location, toggleLocation } = useVenueSearch();

  return (
    <View style={styles.explore}>
      <View style={styles.filterRow}>
        <View style={styles.filters}>
          <FilterBar filters={filters} onChange={setFilters} location={location} onToggleLocation={toggleLocation} />
        </View>
        <Touchable label="지도로 보기" onPress={() => router.navigate('/map')} style={styles.mapButton}>
          <Feather name="map" size={15} color={colors.ink} />
          <Text style={styles.mapText}>지도</Text>
        </Touchable>
      </View>
      {location.state === 'failed' && <Text style={styles.notice}>{location.message}</Text>}
      <VenueList
        query={toVenueQuery(filters, keyword, location)}
        emptyMessage={keyword.trim() ? '검색 결과가 없어요.' : undefined}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 12, paddingBottom: 28 },
  heading: { minHeight: 34, marginHorizontal: screenPadding, flexDirection: 'row', alignItems: 'center' },
  rule: { marginHorizontal: screenPadding, marginVertical: 9, fontSize: 13, color: colors.muted },
  explore: { flex: 1 },
  filterRow: { flexDirection: 'row', alignItems: 'center' },
  filters: { flex: 1, minWidth: 0 },
  mapButton: {
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginRight: screenPadding,
    paddingHorizontal: 12,
    borderRadius: 17,
    backgroundColor: colors.panel,
  },
  mapText: { fontSize: 13, fontWeight: '600', color: colors.ink },
  notice: { marginHorizontal: screenPadding, marginBottom: 4, fontSize: 12, color: colors.muted },
});
