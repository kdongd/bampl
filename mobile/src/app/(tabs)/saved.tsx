import Feather from '@expo/vector-icons/Feather';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';

import { getMySavedEvents, MY_EVENT_SAVES_KEY } from '@/api/events';
import { getMySaves, MY_SAVES_KEY, setVenueSaved, type VenueCategory, type VenueSummary } from '@/api/venues';
import { ActionButton } from '@/components/ActionButton';
import { BottomSheet, SheetOption } from '@/components/BottomSheet';
import { confirm } from '@/components/confirm';
import { IconMessage } from '@/components/IconMessage';
import { SavedEventList } from '@/components/saved/SavedEventList';
import { ErrorView, LoadingView } from '@/components/StateView';
import { Touchable } from '@/components/Touchable';
import { UnderlineTabs } from '@/components/UnderlineTabs';
import { CategoryChips } from '@/components/venue/CategoryChips';
import { VenueCard } from '@/components/venue/VenueCard';
import { filterSaved, SAVED_SORTS, type SavedSort } from '@/format/saved';
import { useAuth } from '@/state/Auth';
import { colors, screenPadding, touchSize, typography } from '@/theme';

type TabKey = 'venues' | 'events' | 'collections';

/** 2열 칸 사이 간격 (매장 탐색 NEW와 같다) */
const GRID_GAP = 12;

/**
 * 세이브: 위 탭 매장 · 행사 · 컬렉션.
 * 매장 탭은 세이브한 매장을 업종 · 정렬 · 이름 검색으로 보고, 편집에서 여러 곳을 한 번에 세이브 해제한다.
 * 행사 탭은 저장한 행사를 다가오는 행사 · 지난 행사로 나눠 본다. 컬렉션은 서버 기능이 아직 없어 준비 중으로 둔다.
 */
export default function SavedScreen() {
  const { signedIn, openLogin } = useAuth();
  const queryClient = useQueryClient();
  const { width } = useWindowDimensions();
  const [tab, setTab] = useState<TabKey>('venues');
  const [category, setCategory] = useState<VenueCategory | null>(null);
  const [sort, setSort] = useState<SavedSort>('recent');
  const [sortOpen, setSortOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [editing, setEditing] = useState(false);
  const [picked, setPicked] = useState<number[]>([]);
  const [removing, setRemoving] = useState(false);

  const saves = useQuery({ queryKey: MY_SAVES_KEY, queryFn: getMySaves, enabled: signedIn });
  const eventSaves = useQuery({ queryKey: MY_EVENT_SAVES_KEY, queryFn: getMySavedEvents, enabled: signedIn });
  const all = saves.data ?? [];
  const venues = filterSaved(all, { category, keyword, sort });
  const cardWidth = (width - screenPadding * 2 - GRID_GAP) / 2;
  const onVenues = tab === 'venues';

  const stopEditing = () => {
    setEditing(false);
    setPicked([]);
  };
  const stopSearching = () => {
    setSearching(false);
    setKeyword('');
  };
  const togglePick = (id: number) =>
    setPicked((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]));

  const removePicked = async () => {
    const ok = await confirm('세이브를 해제할까요?', `고른 매장 ${picked.length}곳을 세이브에서 뺄게요.`, '해제');
    if (!ok) return;
    setRemoving(true);
    await Promise.allSettled(picked.map((id) => setVenueSaved(id, false)));
    // 홈 · 탐색 · 상세의 세이브 표시도 같이 바뀌게 매장 정보를 모두 다시 받는다
    await queryClient.invalidateQueries({ queryKey: ['venues'] });
    setRemoving(false);
    stopEditing();
  };

  if (!signedIn) {
    return (
      <View style={styles.screen}>
        <Header />
        <IconMessage
          icon="bookmark"
          message="로그인하면 세이브한 매장과 행사를 모아 볼 수 있어요."
          action={{ label: '로그인 · 회원가입', onPress: () => openLogin('/saved') }}
        />
      </View>
    );
  }

  const listHeader = (
    <>
      {searching && (
        <View style={styles.search}>
          <Feather name="search" size={17} color={colors.muted} />
          <TextInput
            autoFocus
            value={keyword}
            onChangeText={setKeyword}
            placeholder="세이브한 매장 이름, 동네 검색"
            placeholderTextColor={colors.muted}
            returnKeyType="search"
            accessibilityLabel="세이브한 매장 검색"
            style={styles.searchInput}
          />
          <Touchable label="검색 닫기" onPress={stopSearching} style={styles.searchClose}>
            <Text style={styles.textButton}>취소</Text>
          </Touchable>
        </View>
      )}
      <CategoryChips value={category} onChange={setCategory} />
      <View style={styles.sortRow}>
        <Text style={typography.meta}>매장 {venues.length}곳</Text>
        <Touchable label={`정렬: ${sortLabel(sort)}`} onPress={() => setSortOpen(true)} style={styles.sortButton}>
          <Text style={styles.sortText}>{sortLabel(sort)}</Text>
          <Feather name="chevron-down" size={15} color={colors.ink} />
        </Touchable>
      </View>
    </>
  );

  return (
    <View style={styles.screen}>
      <Header>
        {onVenues && all.length > 0 && !editing && (
          <Touchable label="세이브한 매장 검색" onPress={() => setSearching(true)} style={styles.iconButton}>
            <Feather name="search" size={22} color={colors.icon} />
          </Touchable>
        )}
        {onVenues && all.length > 0 && (
          <Touchable
            label={editing ? '편집 끝내기' : '편집'}
            onPress={() => (editing ? stopEditing() : setEditing(true))}
            style={styles.editButton}>
            <Text style={styles.textButton}>{editing ? '완료' : '편집'}</Text>
          </Touchable>
        )}
      </Header>

      <UnderlineTabs
        tabs={[
          { key: 'venues', title: saves.data ? `매장 ${all.length}` : '매장' },
          { key: 'events', title: eventSaves.data ? `행사 ${eventSaves.data.length}` : '행사' },
          { key: 'collections', title: '컬렉션' },
        ]}
        value={tab}
        onChange={(key) => {
          stopEditing();
          setTab(key);
        }}
      />

      {tab === 'events' ? (
        <SavedEventList />
      ) : tab === 'collections' ? (
        <IconMessage icon="folder" message={'컬렉션은 준비 중이에요.\n세이브한 매장을 나만의 목록으로 묶을 수 있게 할게요.'} />
      ) : saves.isPending ? (
        <LoadingView />
      ) : saves.isError ? (
        <ErrorView message="세이브한 매장을 불러오지 못했어요." onRetry={() => saves.refetch()} />
      ) : all.length === 0 ? (
        <IconMessage
          icon="bookmark"
          message="아직 저장한 매장이 없어요."
          action={{ label: '매장 둘러보기', onPress: () => router.navigate('/') }}
        />
      ) : (
        <FlatList
          data={venues}
          keyExtractor={(venue) => String(venue.id)}
          numColumns={2}
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={listHeader}
          ListHeaderComponentStyle={styles.listHeader}
          ListEmptyComponent={<Text style={[typography.empty, styles.noMatch]}>조건에 맞는 매장이 없어요.</Text>}
          renderItem={({ item }) => (
            <SavedCard
              venue={item}
              width={cardWidth}
              editing={editing}
              picked={picked.includes(item.id)}
              onPick={() => togglePick(item.id)}
            />
          )}
          refreshControl={
            <RefreshControl
              refreshing={saves.isRefetching}
              onRefresh={() => void saves.refetch()}
              tintColor={colors.icon}
              colors={[colors.icon]}
            />
          }
        />
      )}

      {editing && (
        <View style={styles.editBar}>
          <Text style={styles.editCount}>{picked.length}곳 선택</Text>
          <View style={styles.editAction}>
            <ActionButton
              label="세이브 해제"
              icon="bookmark"
              disabled={picked.length === 0 || removing}
              onPress={removePicked}
            />
          </View>
        </View>
      )}

      <BottomSheet open={sortOpen} title="정렬" onClose={() => setSortOpen(false)}>
        {SAVED_SORTS.map((option) => (
          <SheetOption
            key={option.sort}
            label={option.label}
            selected={option.sort === sort}
            onPress={() => {
              setSort(option.sort);
              setSortOpen(false);
            }}
          />
        ))}
      </BottomSheet>
    </View>
  );
}

const sortLabel = (sort: SavedSort) => SAVED_SORTS.find((option) => option.sort === sort)?.label ?? '';

/** 큰 제목 '세이브' + 오른쪽 버튼들 */
function Header({ children }: { children?: ReactNode }) {
  return (
    <View style={styles.header}>
      <Text accessibilityRole="header" style={typography.pageTitle}>
        세이브
      </Text>
      <View style={styles.headerActions}>{children}</View>
    </View>
  );
}

type SavedCardProps = {
  venue: VenueSummary;
  width: number;
  editing: boolean;
  picked: boolean;
  onPick: () => void;
};

/** 매장 탐색과 같은 2열 칸. 편집 중에는 카드 전체가 고르는 버튼이 된다 */
function SavedCard({ venue, width, editing, picked, onPick }: SavedCardProps) {
  return (
    <View style={{ width }}>
      <VenueCard venue={venue} width={width} />
      {editing && (
        <Touchable
          label={picked ? `${venue.name} 선택 해제` : `${venue.name} 선택`}
          selected={picked}
          onPress={onPick}
          style={[styles.pickCover, picked && styles.pickCoverOn]}>
          <View style={[styles.pickCircle, picked && styles.pickCircleOn]}>
            {picked && <Feather name="check" size={15} color={colors.onAccent} />}
          </View>
        </Touchable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: screenPadding,
    paddingRight: 6,
    paddingTop: 12,
    paddingBottom: 9,
  },
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  iconButton: { width: touchSize, height: touchSize, alignItems: 'center', justifyContent: 'center' },
  editButton: { minWidth: touchSize, height: touchSize, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  textButton: { fontSize: 15, fontWeight: '600', color: colors.ink },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    marginHorizontal: screenPadding,
    paddingLeft: 14,
    minHeight: 44,
    borderRadius: 22,
    backgroundColor: colors.panel,
  },
  searchInput: { flex: 1, fontSize: 15, color: colors.ink, paddingVertical: 10 },
  searchClose: { height: 44, justifyContent: 'center', paddingHorizontal: 14 },
  listHeader: { marginHorizontal: -screenPadding, marginBottom: 4 },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: screenPadding,
    paddingRight: 6,
  },
  sortButton: { flexDirection: 'row', alignItems: 'center', gap: 3, height: touchSize, paddingHorizontal: 10 },
  sortText: { fontSize: 13, fontWeight: '600', color: colors.ink },
  content: { paddingHorizontal: screenPadding, paddingBottom: 28 },
  gridRow: { gap: GRID_GAP, marginBottom: 20 },
  noMatch: { textAlign: 'center', paddingTop: 48 },
  pickCover: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 12, padding: 8 },
  pickCoverOn: { backgroundColor: 'rgba(255, 255, 255, 0.35)' },
  pickCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.onAccent,
    backgroundColor: colors.shade,
  },
  pickCircleOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  editBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: screenPadding,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    backgroundColor: colors.background,
  },
  editCount: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.ink },
  editAction: { minWidth: 140 },
});
