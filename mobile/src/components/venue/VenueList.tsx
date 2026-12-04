import { useInfiniteQuery } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet } from 'react-native';

import { getVenues, type VenueQuery } from '@/api/venues';
import { EmptyView, ErrorView, LoadingView } from '@/components/StateView';
import { colors, screenPadding } from '@/theme';

import { VenueRow } from './VenueRow';

type Props = {
  query: VenueQuery;
  /** 목록 위에 같이 스크롤되는 것 (업종 바로가기, 제목 등) */
  header?: ReactElement;
  emptyMessage?: string;
};

const PAGE_SIZE = 20;

/** 조건에 맞는 매장 목록. 끝까지 내리면 다음 페이지를 이어서 불러온다. */
export function VenueList({ query, header, emptyMessage = '이 조건에 맞는 매장이 없어요.' }: Props) {
  const venues = useInfiniteQuery({
    queryKey: ['venues', 'list', query],
    queryFn: ({ pageParam }) => getVenues({ ...query, cursor: pageParam, size: PAGE_SIZE }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });

  const items = venues.data?.pages.flatMap((page) => page.venues) ?? [];

  return (
    <FlatList
      data={items}
      keyExtractor={(venue) => String(venue.id)}
      renderItem={({ item }) => <VenueRow venue={item} />}
      ListHeaderComponent={header}
      ListEmptyComponent={
        venues.isPending ? (
          <LoadingView />
        ) : venues.isError ? (
          <ErrorView message="매장 정보를 불러오지 못했어요." onRetry={() => venues.refetch()} />
        ) : (
          <EmptyView message={emptyMessage} />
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
      contentContainerStyle={styles.content}
    />
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: screenPadding, paddingBottom: 28 },
  more: { paddingVertical: 16 },
});
