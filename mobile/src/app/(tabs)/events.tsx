import Feather from '@expo/vector-icons/Feather';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, SectionList, StyleSheet, Text, View } from 'react-native';

import { getEvents, type EventCategory } from '@/api/events';
import { getNeighborhoods } from '@/api/venues';
import { BottomSheet, SheetOption } from '@/components/BottomSheet';
import { Chip } from '@/components/Chip';
import { CalendarSheet } from '@/components/event/CalendarSheet';
import { HotNow } from '@/components/event/HotNow';
import { TicketCard, TicketCardSkeleton } from '@/components/event/TicketCard';
import { Skeleton } from '@/components/Skeleton';
import { ErrorView } from '@/components/StateView';
import { Touchable } from '@/components/Touchable';
import {
  DATE_PRESETS,
  dayHeaderText,
  groupByDate,
  presetRange,
  seoulToday,
  shortDateText,
  type DatePreset,
} from '@/format/event';
import { useText } from '@/i18n';
import { colors, screenPadding, touchSize, typography } from '@/theme';

const PAGE_SIZE = 50;
const DEFAULT_PRESET: DatePreset = 'week';

/** 종류 칩은 자리가 좁아 짧은 이름으로 보여 준다 (카드에는 원래 이름) */
const CATEGORY_CHIPS: EventCategory[] = ['PARTY_DJ', 'ROTATION_DATING', 'LIVE_POPUP', 'TASTING_CLASS'];

/**
 * 행사: 맨 위 HOT NOW 카드, 그 아래 '다가오는 이벤트'는 기간(전체 일정 · 오늘 · 이번 주 · 주말) 또는 달력에서 고른 하루, 종류, 동네로 거른 회차를
 * 시작한 날짜별로 묶어 시간순으로 보여 준다.
 * 날짜를 고르면 기간 칩 대신 날짜 칩이 켜지고, 날짜를 풀면 고르기 전 기간으로 돌아간다.
 */
export default function EventsScreen() {
  const t = useText().event;
  const today = seoulToday();
  const [preset, setPreset] = useState<DatePreset>(DEFAULT_PRESET);
  const [date, setDate] = useState<string | null>(null);
  const [category, setCategory] = useState<EventCategory | null>(null);
  const [neighborhoodId, setNeighborhoodId] = useState<number | null>(null);
  const [sheet, setSheet] = useState<'calendar' | 'neighborhood' | null>(null);
  const neighborhoods = useQuery({ queryKey: ['neighborhoods'], queryFn: getNeighborhoods, staleTime: Infinity });

  const range = date ? { from: date, to: date } : presetRange(preset, today);
  const query = { ...range, category, neighborhoodId };
  const events = useInfiniteQuery({
    queryKey: ['events', 'list', query],
    queryFn: ({ pageParam }) => getEvents({ ...query, cursor: pageParam, size: PAGE_SIZE }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
  const sections = groupByDate(events.data?.pages.flatMap((page) => page.events) ?? []);

  const filtered = date !== null || preset !== DEFAULT_PRESET || category !== null || neighborhoodId !== null;
  const resetFilters = () => {
    setPreset(DEFAULT_PRESET);
    setDate(null);
    setCategory(null);
    setNeighborhoodId(null);
  };

  /** 달력에서 고른 날짜를 다시 고르면 풀린다 */
  const pickDate = (picked: string) => {
    setDate(picked === date ? null : picked);
    setSheet(null);
  };

  const neighborhoodName = neighborhoods.data?.find((n) => n.id === neighborhoodId)?.name;

  return (
    <View style={styles.screen}>
      <View style={styles.top}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {/* 고른 날짜는 맨 앞에 두어 바로 보이게 한다 */}
          {date && <Chip label={shortDateText(date, t)} selected clear onPress={() => setDate(null)} />}
          {DATE_PRESETS.map((item) => (
            <Chip
              key={item}
              label={t.presets[item]}
              selected={date === null && preset === item}
              onPress={() => {
                setPreset(item);
                setDate(null);
              }}
            />
          ))}
        </ScrollView>
        <Touchable label={t.pickDate} onPress={() => setSheet('calendar')} style={styles.icon}>
          <Feather name="calendar" size={22} color={colors.icon} />
        </Touchable>
      </View>

      <View style={styles.line} />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chips}
        contentContainerStyle={[styles.chipRow, styles.categoryRow]}>
        <Chip label={t.all} selected={category === null} onPress={() => setCategory(null)} />
        {CATEGORY_CHIPS.map((c) => (
          <Chip key={c} label={t.categoryChips[c]} selected={category === c} onPress={() => setCategory(c)} />
        ))}
        <Chip label={neighborhoodName ?? t.neighborhood} selected={!!neighborhoodName} more onPress={() => setSheet('neighborhood')} />
      </ScrollView>

      <SectionList
        sections={sections}
        keyExtractor={(item) => `${item.eventId}-${item.startsAt}`}
        renderItem={({ item }) => <TicketCard event={item} />}
        renderSectionHeader={({ section }) => (
          <View style={styles.dayHeader}>
            <Text accessibilityRole="header" style={styles.dayTitle}>
              {dayHeaderText(section.date, t)}
            </Text>
            {section.date === today && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{t.today}</Text>
              </View>
            )}
            <Text style={styles.count}>{t.count(section.data.length)}</Text>
          </View>
        )}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={
          <>
            <HotNow />
            <Text accessibilityRole="header" style={styles.sectionTitle}>
              {t.upcomingTitle}
            </Text>
          </>
        }
        ListEmptyComponent={
          events.isPending ? (
            <Skeleton>
              <View style={styles.dayHeader}>
                <View style={styles.boneTitle} />
              </View>
              <TicketCardSkeleton />
              <TicketCardSkeleton />
              <TicketCardSkeleton />
            </Skeleton>
          ) : events.isError ? (
            <ErrorView message={t.loadError} onRetry={() => events.refetch()} />
          ) : (
            <View style={styles.empty}>
              <Feather name="calendar" size={28} color={colors.muted} />
              <Text style={typography.empty}>{t.empty}</Text>
              {filtered && (
                <Touchable label={t.resetFilters} onPress={resetFilters} style={styles.reset}>
                  <Feather name="rotate-ccw" size={14} color={colors.ink} />
                  <Text style={styles.resetText}>{t.resetFilters}</Text>
                </Touchable>
              )}
            </View>
          )
        }
        ListFooterComponent={events.isFetchingNextPage ? <ActivityIndicator color={colors.accent} style={styles.more} /> : undefined}
        onEndReached={() => {
          if (events.hasNextPage && !events.isFetchingNextPage) void events.fetchNextPage();
        }}
        onEndReachedThreshold={0.4}
        refreshControl={
          <RefreshControl
            refreshing={events.isRefetching && !events.isFetchingNextPage}
            onRefresh={() => void events.refetch()}
            tintColor={colors.icon}
            colors={[colors.icon]}
          />
        }
        contentContainerStyle={styles.content}
      />

      <CalendarSheet
        open={sheet === 'calendar'}
        today={today}
        selected={date}
        category={category}
        neighborhoodId={neighborhoodId}
        onPick={pickDate}
        onClose={() => setSheet(null)}
      />

      <BottomSheet open={sheet === 'neighborhood'} title={t.neighborhood} onClose={() => setSheet(null)}>
        <SheetOption
          label={t.all}
          selected={neighborhoodId === null}
          onPress={() => {
            setNeighborhoodId(null);
            setSheet(null);
          }}
        />
        {neighborhoods.data?.map((n) => (
          <SheetOption
            key={n.id}
            label={n.name}
            selected={neighborhoodId === n.id}
            onPress={() => {
              setNeighborhoodId(n.id);
              setSheet(null);
            }}
          />
        ))}
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  top: { flexDirection: 'row', alignItems: 'center', paddingTop: 6, paddingRight: 6 },
  chipRow: { paddingHorizontal: screenPadding, paddingVertical: 8, gap: 6, alignItems: 'center' },
  icon: { width: touchSize, height: touchSize, alignItems: 'center', justifyContent: 'center' },
  line: { height: StyleSheet.hairlineWidth, marginHorizontal: screenPadding, marginTop: 4, backgroundColor: colors.line },
  chips: { flexGrow: 0, flexShrink: 0 },
  categoryRow: { paddingVertical: 10 },
  content: { paddingHorizontal: screenPadding, paddingBottom: 28 },
  sectionTitle: { ...typography.title, paddingTop: 22 },
  dayHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 20, paddingBottom: 10 },
  dayTitle: { fontSize: 15, fontWeight: '700', color: colors.ink },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, backgroundColor: colors.panel },
  badgeText: { fontSize: 11, fontWeight: '600', color: colors.ink },
  count: { marginLeft: 'auto', fontSize: 12, color: colors.muted },
  boneTitle: { width: 120, height: 14, borderRadius: 4, backgroundColor: colors.skeleton },
  empty: { alignItems: 'center', gap: 10, paddingVertical: 48 },
  reset: {
    minHeight: touchSize,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.outline,
  },
  resetText: { fontSize: 14, fontWeight: '600', color: colors.ink },
  more: { paddingVertical: 16 },
});
