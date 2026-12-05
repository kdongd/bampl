import { useInfiniteQuery } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, useWindowDimensions } from 'react-native';

import { getVenues, type VenueQuery } from '@/api/venues';
import { GridSkeleton, RowsSkeleton } from '@/components/Skeleton';
import { EmptyView, ErrorView } from '@/components/StateView';
import { useText } from '@/i18n';
import { colors, screenPadding } from '@/theme';

import { VenueCard } from './VenueCard';
import { VenueRow } from './VenueRow';

type Props = {
  query: VenueQuery;
  /** 목록 위에 같이 스크롤되는 것 (업종 바로가기, 제목 등) */
  header?: ReactElement;
  emptyMessage?: string;
  /** true면 2열 큰 사진 칸 (NEW 탭), 아니면 한 줄씩 */
  grid?: boolean;
  /** 2열 칸 사진 왼쪽 위 표시 (예: "NEW") */
  badge?: string;
};

const PAGE_SIZE = 20;
/** 2열 칸 사이 간격 */
const GRID_GAP = 12;

/** 조건에 맞는 매장 목록. 끝까지 내리면 다음 페이지를 이어서 불러온다. */
export function VenueList({ query, header, emptyMessage, grid = false, badge }: Props) {
  const t = useText().venue;
  const venues = useInfiniteQuery({
    queryKey: ['venues', 'list', query],
    queryFn: ({ pageParam }) => getVenues({ ...query, cursor: pageParam, size: PAGE_SIZE }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });

  const { width } = useWindowDimensions();
  // 마지막 줄에 한 칸만 남아도 반 폭을 지키게 너비를 정해 준다
  const cardWidth = (width - screenPadding * 2 - GRID_GAP) / 2;

  const items = venues.data?.pages.flatMap((page) => page.venues) ?? [];

  return (
    <FlatList
      // 한 줄 ↔ 2열을 바꾸면 목록을 새로 그려야 한다
      key={grid ? 'grid' : 'rows'}
      data={items}
      keyExtractor={(venue) => String(venue.id)}
      numColumns={grid ? 2 : 1}
      columnWrapperStyle={grid ? styles.gridRow : undefined}
      renderItem={({ item }) => (grid ? <VenueCard venue={item} badge={badge} width={cardWidth} /> : <VenueRow venue={item} />)}
      ListHeaderComponent={header}
      ListEmptyComponent={
        venues.isPending ? (
          grid ? <GridSkeleton cardWidth={cardWidth} /> : <RowsSkeleton />
        ) : venues.isError ? (
          <ErrorView message={t.loadError} onRetry={() => venues.refetch()} />
        ) : (
          <EmptyView message={emptyMessage ?? t.noMatch} />
        )
      }
      ListFooterComponent={venues.isFetchingNextPage ? <ActivityIndicator color={colors.accent} style={styles.more} /> : undefined}
      onEndReached={() => {
        if (venues.hasNextPage && !venues.isFetchingNextPage) void venues.fetchNextPage();
      }}
      onEndReachedThreshold={0.4}
      refreshControl={
        <RefreshControl
          refreshing={venues.isRefetching && !venues.isFetchingNextPage}
          onRefresh={() => void venues.refetch()}
          tintColor={colors.icon}
          colors={[colors.icon]}
        />
      }
      keyboardShouldPersistTaps="handled"
      // 2열은 머리말(큰 카드 줄)이 화면 끝까지 닿게 줄마다 옆 여백을 준다
      contentContainerStyle={grid ? styles.gridContent : styles.content}
    />
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: screenPadding, paddingBottom: 28 },
  gridContent: { paddingBottom: 28 },
  gridRow: { paddingHorizontal: screenPadding, gap: GRID_GAP, marginBottom: 22 },
  more: { paddingVertical: 16 },
});
