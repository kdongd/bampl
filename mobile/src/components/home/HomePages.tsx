import Feather from '@expo/vector-icons/Feather';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { type ReactNode, useEffect, useState } from 'react';
import { Animated, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { getThisWeekEvents } from '@/api/events';
import { getHotPlaces, getNeighborhoods, getVenues, type HotPlace, type VenueCategory } from '@/api/venues';
import { BottomSheet, SheetOption } from '@/components/BottomSheet';
import { Chip } from '@/components/Chip';
import { RefreshableScroll } from '@/components/RefreshableScroll';
import { BannerSkeleton, RowsSkeleton } from '@/components/Skeleton';
import { EmptyView, ErrorView } from '@/components/StateView';
import { Touchable } from '@/components/Touchable';
import { useText, type Text as TextGroups } from '@/i18n';
import { CategoryChips } from '@/components/venue/CategoryChips';
import { VenueList } from '@/components/venue/VenueList';
import { colors, screenPadding, typography } from '@/theme';

import { CategoryShortcuts } from './CategoryShortcuts';
import { BannerCards, type BannerItem } from './BannerCards';
import { HotPlaceList, PickList } from './HotPlaces';
import { WeeklyEvents } from './WeeklyEvents';

/** 홈 상단 탭: 추천 · 랭킹 · NEW (랭킹 탭은 맨 위에 이달의 밤플을 보여 준다) */
export const HOME_PAGES = ['recommend', 'ranking', 'newest'] as const;

export type HomePageKey = (typeof HOME_PAGES)[number];

/** 추천 맨 위 큰 제목 + 오른쪽 화살표 (누르면 그 탭으로) */
function LeadTitle({ children, onMore }: { children: string; onMore?: () => void }) {
  const t = useText().home;
  return (
    <View style={styles.lead}>
      <Text accessibilityRole="header" style={styles.leadText}>
        {children}
      </Text>
      {onMore && (
        <Touchable label={t.seeAllOf(children)} role="link" onPress={onMore} style={styles.arrow}>
          <Feather name="arrow-right" size={22} color={colors.ink} />
        </Touchable>
      )}
    </View>
  );
}

/**
 * 맨 위 제목 + 큰 사진 칸을 두 장 나란히 두고, 탭에 따라 옆으로 미끄러지듯 바꾼다.
 * 아래 내용은 움직이지 않는다. 두 칸은 같은 높이를 쓴다.
 */
function LeadPager({ page, children }: { page: 0 | 1; children: [ReactNode, ReactNode] }) {
  const { width } = useWindowDimensions();
  const [position] = useState(() => new Animated.Value(page));

  useEffect(() => {
    Animated.timing(position, { toValue: page, duration: 320, useNativeDriver: true }).start();
  }, [page, position]);

  const translateX = position.interpolate({ inputRange: [0, 1], outputRange: [0, -width] });
  return (
    <View style={styles.pagerFrame}>
      <Animated.View style={[styles.pagerRow, { width: width * 2, transform: [{ translateX }] }]}>
        {children.map((child, i) => (
          <View
            key={i}
            style={{ width }}
            accessibilityElementsHidden={i !== page}
            importantForAccessibility={i === page ? 'auto' : 'no-hide-descendants'}>
            {child}
          </View>
        ))}
      </Animated.View>
    </View>
  );
}

/** 이달의 밤플 한 자리 → 큰 카드 */
const hotPlaceCard = (place: HotPlace, t: TextGroups['home']): BannerItem => ({
  venueId: place.venue.id,
  photoUrl: place.venue.thumbnailUrl,
  badge: t.rank(place.rank),
  title: place.venue.name,
  meta: `${place.venue.neighborhood.name} · ${place.venue.categoryLabel} · ${t.monthlySaves(place.monthlySaves)}`,
});

function SectionTitle({ children, onMore }: { children: string; onMore?: () => void }) {
  const t = useText().home;
  return (
    <View style={styles.heading}>
      <Text accessibilityRole="header" style={[typography.sectionTitle, styles.headingText]}>
        {children}
      </Text>
      {onMore && (
        <Touchable label={t.seeAllOf(children)} role="link" onPress={onMore} style={styles.more}>
          <Text style={styles.moreText}>{t.seeAll}</Text>
          <Feather name="chevron-right" size={15} color={colors.muted} />
        </Touchable>
      )}
    </View>
  );
}

/** 홈에는 이달의 밤플을 3위까지만, 나머지는 이달의 밤플 탭에서 */
const HOME_HOT_PLACES = 3;

/** 밤플 PICK에 보여 줄 매장 수 */
const PICK_SIZE = 5;

type RecommendProps = {
  /** pick: 맨 위가 밤플 PICK(최근 등록 매장) · hot: 맨 위가 이달의 밤플 순위 큰 카드 */
  lead: 'pick' | 'hot';
  onOpenRanking: () => void;
  onOpenNewest: () => void;
};

/**
 * 홈 메인. 추천 탭은 맨 위에 밤플 PICK(최근 등록 매장, 나중에 돈 내고 올리는 광고 자리),
 * 이달의 밤플 탭은 같은 메인에서 맨 위 제목 + 큰 카드만 옆으로 넘겨 이달의 밤플 1~5위를 보여 준다.
 * 그 아래는 업종 바로가기 + (추천: 이달의 밤플 1~3위 / 랭킹: 밤플 PICK 3곳) + 이번 주 이벤트.
 * 화살표 · 전체보기는 화면을 옮기지 않고 위 탭을 바꾼다.
 */
export function RecommendPage({ lead, onOpenRanking, onOpenNewest }: RecommendProps) {
  const t = useText().home;
  const pick = useQuery({
    queryKey: ['venues', 'newest', PICK_SIZE],
    queryFn: () => getVenues({ newest: true, size: PICK_SIZE }),
  });
  const hot = useQuery({ queryKey: ['venues', 'hot-places', null], queryFn: () => getHotPlaces() });
  const events = useQuery({ queryKey: ['events', 'this-week'], queryFn: getThisWeekEvents });
  const queries = [pick, hot, events];

  return (
    <RefreshableScroll
      refreshing={queries.some((q) => q.isRefetching)}
      onRefresh={() => queries.forEach((q) => void q.refetch())}
      contentContainerStyle={[styles.content, styles.sections]}>
      <LeadPager page={lead === 'pick' ? 0 : 1}>
        <View>
          <LeadTitle onMore={onOpenNewest}>{t.pick}</LeadTitle>
          {pick.isPending ? (
            <BannerSkeleton />
          ) : pick.isError ? (
            <ErrorView message={t.venueLoadError} onRetry={() => pick.refetch()} />
          ) : pick.data.venues.length ? (
            <BannerCards
              active={lead === 'pick'}
              items={pick.data.venues.map((venue) => ({
                venueId: venue.id,
                photoUrl: venue.thumbnailUrl,
                badge: 'NEW',
                title: venue.name,
                meta: `${venue.neighborhood.name} · ${venue.categoryLabel}`,
              }))}
            />
          ) : (
            <EmptyView message={t.noVenues} />
          )}
        </View>
        <View>
          <LeadTitle>{t.hotPlaces}</LeadTitle>
          {hot.isPending ? (
            <BannerSkeleton />
          ) : hot.isError ? (
            <ErrorView message={t.hotPlacesLoadError} onRetry={() => hot.refetch()} />
          ) : hot.data.places.length ? (
            <BannerCards active={lead === 'hot'} items={hot.data.places.map((place) => hotPlaceCard(place, t))} />
          ) : (
            <EmptyView message={t.noHotPlaces} />
          )}
        </View>
      </LeadPager>
      <CategoryShortcuts />
      {/* 위 큰 카드와 겹치지 않게: 추천 탭은 이달의 밤플 순위, 랭킹 탭은 밤플 PICK */}
      {lead === 'pick' ? (
        <View>
          <SectionTitle onMore={onOpenRanking}>{t.hotPlaces}</SectionTitle>
          {hot.isPending ? (
            <RowsSkeleton count={3} thumb={64} rank padded />
          ) : hot.isError ? (
            <ErrorView message={t.hotPlacesLoadError} onRetry={() => hot.refetch()} />
          ) : hot.data.places.length ? (
            <HotPlaceList places={hot.data.places.slice(0, HOME_HOT_PLACES)} />
          ) : (
            <EmptyView message={t.noHotPlaces} />
          )}
        </View>
      ) : (
        <View>
          <SectionTitle onMore={onOpenNewest}>{t.pick}</SectionTitle>
          {pick.isPending ? (
            <RowsSkeleton count={3} thumb={64} rank padded />
          ) : pick.isError ? (
            <ErrorView message={t.venueLoadError} onRetry={() => pick.refetch()} />
          ) : pick.data.venues.length ? (
            <PickList venues={pick.data.venues.slice(0, HOME_HOT_PLACES)} />
          ) : (
            <EmptyView message={t.noVenues} />
          )}
        </View>
      )}
      {/* 이번 주 이벤트가 없으면 칸째 숨긴다 */}
      {!!events.data?.length && (
        <View>
          <SectionTitle onMore={() => router.navigate('/events')}>{t.weeklyEvents}</SectionTitle>
          <WeeklyEvents events={events.data} />
        </View>
      )}
    </RefreshableScroll>
  );
}

/** NEW 위 큰 카드 줄에 보여 줄 매장 수 */
const SPOTLIGHT_SIZE = 5;

/**
 * NEW: 업종 칩 · 동네 + 맨 위 "주목할 새로운 공간" 큰 카드(나중에 돈 내고 올린 매장 자리, 지금은 최근 등록 매장)
 * + 최근 등록한 매장 2열 목록. 칩은 아래 목록에만 걸린다.
 */
export function NewVenuesPage({ active }: { /** 이 탭이 보일 때만 큰 카드를 자동으로 넘긴다 */ active: boolean }) {
  const t = useText().home;
  const [category, setCategory] = useState<VenueCategory | null>(null);
  const [neighborhoodId, setNeighborhoodId] = useState<number | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const neighborhoods = useQuery({ queryKey: ['neighborhoods'], queryFn: getNeighborhoods, staleTime: Infinity });
  const spotlight = useQuery({
    queryKey: ['venues', 'newest', SPOTLIGHT_SIZE],
    queryFn: () => getVenues({ newest: true, size: SPOTLIGHT_SIZE }),
  });
  const neighborhoodName = neighborhoods.data?.find((n) => n.id === neighborhoodId)?.name;

  const pickNeighborhood = (id: number | null) => {
    setNeighborhoodId(id);
    setSheetOpen(false);
  };

  return (
    <View style={styles.page}>
      <CategoryChips value={category} onChange={setCategory}>
        <Chip label={neighborhoodName ?? t.neighborhood} selected={!!neighborhoodName} more onPress={() => setSheetOpen(true)} />
      </CategoryChips>
      <VenueList
        grid
        badge="NEW"
        query={{ newest: true, category: category ?? undefined, neighborhoodId: neighborhoodId ?? undefined }}
        emptyMessage={category || neighborhoodId ? t.noNewVenuesMatch : t.noVenues}
        header={
          <View style={styles.newHeader}>
            {!!spotlight.data?.venues.length && (
              <View>
                <SectionTitle>{t.spotlight}</SectionTitle>
                <BannerCards
                  active={active}
                  items={spotlight.data.venues.map((venue) => ({
                    venueId: venue.id,
                    photoUrl: venue.thumbnailUrl,
                    badge: 'NEW',
                    title: venue.name,
                    meta: `${venue.neighborhood.name} · ${venue.categoryLabel}`,
                  }))}
                />
              </View>
            )}
            <SectionTitle>{t.newVenues}</SectionTitle>
          </View>
        }
      />
      <BottomSheet open={sheetOpen} title={t.neighborhood} onClose={() => setSheetOpen(false)}>
        <SheetOption label={t.all} selected={neighborhoodId === null} onPress={() => pickNeighborhood(null)} />
        {neighborhoods.data?.map((n) => (
          <SheetOption key={n.id} label={n.name} selected={neighborhoodId === n.id} onPress={() => pickNeighborhood(n.id)} />
        ))}
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 12, paddingBottom: 28 },
  /** 추천 탭 구역 사이 간격 */
  sections: { gap: 28 },
  pagerFrame: { overflow: 'hidden' },
  pagerRow: { flexDirection: 'row' },
  lead: { minHeight: 44, marginHorizontal: screenPadding, marginBottom: 8, flexDirection: 'row', alignItems: 'center' },
  leadText: { flex: 1, fontSize: 26, fontWeight: '800', letterSpacing: -0.6, color: colors.ink },
  arrow: { width: 44, height: 44, alignItems: 'flex-end', justifyContent: 'center' },
  heading: { minHeight: 44, marginHorizontal: screenPadding, flexDirection: 'row', alignItems: 'center' },
  headingText: { flex: 1 },
  more: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 2 },
  moreText: { fontSize: 13, color: colors.muted },
  page: { flex: 1 },
  newHeader: { gap: 20, paddingTop: 4, paddingBottom: 4 },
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
