import Feather from '@expo/vector-icons/Feather';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useDeferredValue, useState } from 'react';
import { Keyboard, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { getHotPlaces, getVenues, type VenueSummary } from '@/api/venues';
import { Touchable } from '@/components/Touchable';
import { VenuePhoto } from '@/components/venue/VenuePhoto';
import { venueMetaText } from '@/format/venue';
import { useText } from '@/i18n';
import { useRecentSearches } from '@/search/useRecentSearches';
import { useVenueSearch } from '@/state/VenueSearch';
import { colors, screenPadding, touchSize } from '@/theme';

/** 글자를 쓰는 동안 아래에 바로 보여 줄 매장 수 */
const SUGGEST_SIZE = 20;
/** 새로 들어온 매장 동그라미 수 (홈 NEW 큰 카드와 같은 목록) */
const NEW_SIZE = 5;

/**
 * 검색 화면: 메인 · 지도의 검색칸을 누르면 열린다.
 * - 빈칸일 때: 최근 검색어 · 새로 들어온 매장 · 이달의 밤플 순위
 * - 글자를 쓰면: 이름 · 동네 · 업종이 맞는 매장을 바로 보여 준다
 * - 검색을 누르면: 그 말로 지도 탭의 목록 · 핀을 거른다
 */
export default function SearchScreen() {
  const t = useText();
  const { keyword, setKeyword } = useVenueSearch();
  const [text, setText] = useState(keyword);
  const { recent, add, remove, clear } = useRecentSearches();

  const typed = useDeferredValue(text.trim());
  const suggest = useQuery({
    queryKey: ['venues', 'search', typed],
    queryFn: () => getVenues({ keyword: typed, size: SUGGEST_SIZE }),
    enabled: typed.length > 0,
    placeholderData: keepPreviousData,
  });

  // 검색어로 지도 탭을 연다
  const search = (word: string) => {
    const value = word.trim();
    Keyboard.dismiss();
    add(value);
    setKeyword(value);
    router.dismissTo('/map');
  };

  const openVenue = (venue: VenueSummary) => {
    if (text.trim()) add(text);
    router.push(`/venues/${venue.id}`);
  };

  return (
    <View style={styles.screen}>
      <View style={styles.top}>
        <View style={styles.field}>
          <Feather name="search" size={16} color={colors.icon} />
          <TextInput
            autoFocus
            accessibilityLabel={t.search.label}
            placeholder={t.search.placeholder}
            placeholderTextColor={colors.placeholder}
            value={text}
            onChangeText={setText}
            returnKeyType="search"
            onSubmitEditing={() => search(text)}
            style={styles.input}
          />
          {!!text && (
            <Touchable label={t.search.clear} onPress={() => setText('')} style={styles.clear}>
              <Feather name="x-circle" size={16} color={colors.placeholder} />
            </Touchable>
          )}
        </View>
        <Touchable label={t.search.cancel} onPress={() => router.back()} style={styles.cancel}>
          <Text style={styles.cancelText}>{t.search.cancel}</Text>
        </Touchable>
      </View>

      {text.trim() ? (
        <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={styles.results}>
          <Touchable label={t.search.showAllOnMap(text.trim())} onPress={() => search(text)} style={styles.searchAll}>
            <Feather name="map-pin" size={16} color={colors.ink} />
            <Text numberOfLines={1} style={styles.searchAllText}>
              {t.search.showAllBefore}
              <Text style={styles.bold}>{text.trim()}</Text>
              {t.search.showAllAfter}
            </Text>
            <Feather name="chevron-right" size={18} color={colors.muted} />
          </Touchable>
          {suggest.data?.venues.map((venue) => (
            <Touchable key={venue.id} label={t.venue.details(venue.name)} onPress={() => openVenue(venue)} style={styles.result}>
              <VenuePhoto uri={venue.thumbnailUrl} style={styles.resultPhoto} iconSize={18} />
              <View style={styles.resultText}>
                <Text numberOfLines={1} style={styles.resultName}>
                  {venue.name}
                </Text>
                <Text numberOfLines={1} style={styles.muted}>
                  {venueMetaText(venue)}
                </Text>
              </View>
            </Touchable>
          ))}
          {suggest.data && suggest.data.venues.length === 0 && !suggest.isPlaceholderData && (
            <Text style={styles.empty}>{t.search.noResults}</Text>
          )}
        </ScrollView>
      ) : (
        <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={styles.home}>
          {recent.length > 0 && (
            <View>
              <View style={styles.titleRow}>
                <Text style={styles.title}>{t.search.recent}</Text>
                <Touchable label={t.search.clearRecent} onPress={clear} style={styles.titleAction}>
                  <Text style={styles.muted}>{t.search.clearAll}</Text>
                </Touchable>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.recentRow}>
                {recent.map((word) => (
                  <View key={word} style={styles.recent}>
                    <Touchable label={t.search.searchWord(word)} onPress={() => search(word)} style={styles.recentWord}>
                      <Text style={styles.recentText}>{word}</Text>
                    </Touchable>
                    <Touchable label={t.search.removeWord(word)} onPress={() => remove(word)} style={styles.recentRemove}>
                      <Feather name="x" size={13} color={colors.muted} />
                    </Touchable>
                  </View>
                ))}
              </ScrollView>
            </View>
          )}
          <NewVenues />
          <HotRanking />
        </ScrollView>
      )}
    </View>
  );
}

/** 새로 들어온 매장: 동그라미 사진 + 이름 두 줄 */
function NewVenues() {
  const t = useText();
  const newest = useQuery({
    queryKey: ['venues', 'newest', NEW_SIZE],
    queryFn: () => getVenues({ newest: true, size: NEW_SIZE }),
  });
  if (!newest.data?.venues.length) return null;

  return (
    <View>
      <View style={styles.titleRow}>
        <Text style={styles.title}>{t.search.newVenues}</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.circleRow}>
        {newest.data.venues.map((venue) => (
          <Touchable
            key={venue.id}
            label={t.venue.details(venue.name)}
            onPress={() => router.push(`/venues/${venue.id}`)}
            style={styles.circleItem}>
            <VenuePhoto uri={venue.thumbnailUrl} style={styles.circle} iconSize={22} />
            <Text numberOfLines={2} lineBreakStrategyIOS="hangul-word" style={styles.circleName}>
              {venue.name}
            </Text>
          </Touchable>
        ))}
      </ScrollView>
    </View>
  );
}

/**
 * 이달의 밤플 순위 (이번 달 세이브 기준, 홈과 같은 목록).
 * 두 줄로 나누고 왼쪽 줄부터 위에서 아래로 1, 2, 3 …
 */
function HotRanking() {
  const t = useText().search;
  const hot = useQuery({ queryKey: ['venues', 'hot-places', null], queryFn: () => getHotPlaces() });
  const places = hot.data?.places ?? [];
  if (!places.length) return null;

  const half = Math.ceil(places.length / 2);
  const columns = [places.slice(0, half), places.slice(half)];
  const month = Number(hot.data!.month.split('-')[1]);

  return (
    <View>
      <View style={styles.titleRow}>
        <Text style={styles.title}>{t.hotTitle}</Text>
        <Text style={styles.muted}>{t.hotBasis(month)}</Text>
      </View>
      <View style={styles.rankColumns}>
        {columns.map((column, i) => (
          <View key={i} style={styles.rankColumn}>
            {column.map((place) => (
              <Touchable
                key={place.venue.id}
                label={t.hotItem(place.rank, place.venue.name)}
                onPress={() => router.push(`/venues/${place.venue.id}`)}
                style={styles.rankItem}>
                <Text style={styles.rankNumber}>{place.rank}</Text>
                <Text numberOfLines={1} style={styles.rankName}>
                  {place.venue.name}
                </Text>
              </Touchable>
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: screenPadding,
    paddingTop: 2,
    paddingBottom: 6,
  },
  field: {
    flex: 1,
    minWidth: 0,
    height: touchSize,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 14,
    paddingRight: 4,
    borderRadius: touchSize / 2,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.outline,
  },
  input: { flex: 1, minWidth: 0, height: touchSize, paddingVertical: 0, fontSize: 15, color: colors.ink },
  clear: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  cancel: {
    height: touchSize,
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderRadius: touchSize / 2,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.outline,
  },
  cancelText: { fontSize: 15, fontWeight: '600', color: colors.ink },

  home: { gap: 28, paddingTop: 14, paddingBottom: 40 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 32,
    paddingHorizontal: screenPadding,
    marginBottom: 10,
  },
  title: { fontSize: 18, fontWeight: '700', color: colors.ink },
  titleAction: { minHeight: 32, justifyContent: 'center' },
  muted: { fontSize: 13, color: colors.muted },

  recentRow: { paddingHorizontal: screenPadding, gap: 8 },
  recent: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 17,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  recentWord: { minHeight: 34, justifyContent: 'center', paddingLeft: 13, paddingRight: 2 },
  recentText: { fontSize: 14, color: colors.ink },
  recentRemove: { width: 30, height: 34, alignItems: 'center', justifyContent: 'center' },

  circleRow: { paddingHorizontal: screenPadding, gap: 12 },
  circleItem: { width: 76, alignItems: 'center', gap: 8 },
  circle: { width: 76, height: 76, borderRadius: 38 },
  circleName: { fontSize: 13, lineHeight: 17, textAlign: 'center', color: colors.ink },

  rankColumns: { flexDirection: 'row', gap: 8, paddingHorizontal: screenPadding },
  rankColumn: { flex: 1, minWidth: 0, gap: 8 },
  rankItem: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: colors.panel,
  },
  rankNumber: { width: 18, fontSize: 16, fontWeight: '800', color: colors.ink },
  rankName: { flex: 1, fontSize: 15, color: colors.ink },

  results: { paddingBottom: 40 },
  searchAll: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: screenPadding,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  searchAllText: { flex: 1, fontSize: 15, color: colors.ink },
  bold: { fontWeight: '700' },
  result: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: screenPadding },
  resultPhoto: { width: 44, height: 44, borderRadius: 8 },
  resultText: { flex: 1, minWidth: 0, gap: 2 },
  resultName: { fontSize: 15, fontWeight: '600', color: colors.ink },
  empty: { paddingHorizontal: screenPadding, paddingVertical: 24, fontSize: 14, color: colors.muted },
});
