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
import { GridSkeleton } from '@/components/Skeleton';
import { ErrorView } from '@/components/StateView';
import { Touchable } from '@/components/Touchable';
import { UnderlineTabs } from '@/components/UnderlineTabs';
import { CategoryChips } from '@/components/venue/CategoryChips';
import { VenueCard } from '@/components/venue/VenueCard';
import { filterSaved, SAVED_SORTS, type SavedSort } from '@/format/saved';
import { text, useText } from '@/i18n';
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
  const t = useText().saved;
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
    const s = text().saved;
    const ok = await confirm(s.removeTitle, s.removeMessage(picked.length), s.removeOk);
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
          message={t.signInMessage}
          action={{ label: t.signIn, onPress: () => openLogin('/saved') }}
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
            placeholder={t.searchPlaceholder}
            placeholderTextColor={colors.muted}
            returnKeyType="search"
            accessibilityLabel={t.search}
            style={styles.searchInput}
          />
          <Touchable label={t.closeSearch} onPress={stopSearching} style={styles.searchClose}>
            <Text style={styles.textButton}>{t.cancel}</Text>
          </Touchable>
        </View>
      )}
      <CategoryChips value={category} onChange={setCategory} />
      <View style={styles.sortRow}>
        <Text style={typography.meta}>{t.venueCount(venues.length)}</Text>
        <Touchable label={t.sortLabel(t.sorts[sort])} onPress={() => setSortOpen(true)} style={styles.sortButton}>
          <Text style={styles.sortText}>{t.sorts[sort]}</Text>
          <Feather name="chevron-down" size={15} color={colors.ink} />
        </Touchable>
      </View>
    </>
  );

  return (
    <View style={styles.screen}>
      <Header>
        {onVenues && all.length > 0 && !editing && (
          <Touchable label={t.search} onPress={() => setSearching(true)} style={styles.iconButton}>
            <Feather name="search" size={22} color={colors.icon} />
          </Touchable>
        )}
        {onVenues && all.length > 0 && (
          <Touchable
            label={editing ? t.stopEditing : t.edit}
            onPress={() => (editing ? stopEditing() : setEditing(true))}
            style={styles.editButton}>
            <Text style={styles.textButton}>{editing ? t.done : t.edit}</Text>
          </Touchable>
        )}
      </Header>

      <UnderlineTabs
        tabs={[
          { key: 'venues', title: saves.data ? t.tabs.venuesCount(all.length) : t.tabs.venues },
          { key: 'events', title: eventSaves.data ? t.tabs.eventsCount(eventSaves.data.length) : t.tabs.events },
          { key: 'collections', title: t.tabs.collections },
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
        <IconMessage icon="folder" message={t.collectionsSoon} />
      ) : saves.isPending ? (
        <View style={styles.skeleton}>
          <GridSkeleton cardWidth={cardWidth} />
        </View>
      ) : saves.isError ? (
        <ErrorView message={t.loadError} onRetry={() => saves.refetch()} />
      ) : all.length === 0 ? (
        <IconMessage
          icon="bookmark"
          message={t.empty}
          action={{ label: t.browseVenues, onPress: () => router.navigate('/') }}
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
          ListEmptyComponent={<Text style={[typography.empty, styles.noMatch]}>{t.noMatch}</Text>}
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
          <Text style={styles.editCount}>{t.pickedCount(picked.length)}</Text>
          <View style={styles.editAction}>
            <ActionButton
              label={t.unsave}
              icon="bookmark"
              disabled={picked.length === 0 || removing}
              onPress={removePicked}
            />
          </View>
        </View>
      )}

      <BottomSheet open={sortOpen} title={t.sort} onClose={() => setSortOpen(false)}>
        {SAVED_SORTS.map((option) => (
          <SheetOption
            key={option}
            label={t.sorts[option]}
            selected={option === sort}
            onPress={() => {
              setSort(option);
              setSortOpen(false);
            }}
          />
        ))}
      </BottomSheet>
    </View>
  );
}

/** 큰 제목 '세이브' + 오른쪽 버튼들 */
function Header({ children }: { children?: ReactNode }) {
  const t = useText().saved;
  return (
    <View style={styles.header}>
      <Text accessibilityRole="header" style={typography.pageTitle}>
        {t.title}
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
  const t = useText().saved;
  return (
    <View style={{ width }}>
      <VenueCard venue={venue} width={width} />
      {editing && (
        <Touchable
          label={picked ? t.unpick(venue.name) : t.pick(venue.name)}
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
  skeleton: { paddingHorizontal: screenPadding, paddingTop: 16 },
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
