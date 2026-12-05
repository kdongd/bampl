import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CATEGORIES, type VenueCategory } from '@/api/venues';
import { BackHeader } from '@/components/Headers';
import { EmptyView } from '@/components/StateView';
import { FilterBar } from '@/components/venue/FilterBar';
import { EMPTY_FILTERS, toVenueQuery, type VenueFilters } from '@/components/venue/filters';
import { VenueList } from '@/components/venue/VenueList';
import { useText } from '@/i18n';
import { useVenueSearch } from '@/state/VenueSearch';
import { colors, screenPadding } from '@/theme';

/** 업종 전용 목록 — 홈의 업종 바로가기에서 들어온다. 필터는 이 화면 안에서만 쓴다. */
export default function CategoryScreen() {
  const t = useText().venue;
  const { category } = useLocalSearchParams<{ category: string }>();
  const found = CATEGORIES.find((c) => c.category === category);
  const [filters, setFilters] = useState<VenueFilters>(EMPTY_FILTERS);
  const { location, toggleLocation } = useVenueSearch();

  if (!found) {
    return (
      <View style={styles.screen}>
        <BackHeader title={t.title} />
        <EmptyView message={t.unknownCategory} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <BackHeader title={t.category[found.category]} />
      <FilterBar filters={filters} onChange={setFilters} location={location} onToggleLocation={toggleLocation} hideCategory />
      {location.state === 'failed' && <Text style={styles.notice}>{t.location[location.reason]}</Text>}
      <VenueList
        query={toVenueQuery({ ...filters, category: found.category as VenueCategory }, '', location)}
        emptyMessage={t.noMatchInCategory(t.category[found.category])}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  notice: { marginHorizontal: screenPadding, marginBottom: 4, fontSize: 12, color: colors.muted },
});
