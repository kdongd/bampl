import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { CATEGORIES, getNeighborhoods } from '@/api/venues';
import { BottomSheet, SheetOption } from '@/components/BottomSheet';
import { Chip } from '@/components/Chip';
import type { MyLocation } from '@/hooks/useMyLocation';
import { useText } from '@/i18n';
import { screenPadding } from '@/theme';

import { BUDGETS, type VenueFilters } from './filters';

type Props = {
  filters: VenueFilters;
  onChange: (filters: VenueFilters) => void;
  location: MyLocation;
  onToggleLocation: () => void;
  /** 업종 페이지처럼 업종이 정해진 곳에서는 업종 칩을 숨긴다 */
  hideCategory?: boolean;
};

type SheetKind = 'neighborhood' | 'category' | 'budget' | null;

/** 필터 칩 줄: 가까운 순 · 영업 중 · 동네 · 업종 · 예산 */
export function FilterBar({ filters, onChange, location, onToggleLocation, hideCategory }: Props) {
  const t = useText().venue;
  const [sheet, setSheet] = useState<SheetKind>(null);
  const neighborhoods = useQuery({ queryKey: ['neighborhoods'], queryFn: getNeighborhoods, staleTime: Infinity });

  const neighborhoodName = neighborhoods.data?.find((n) => n.id === filters.neighborhoodId)?.name;
  const categoryName = filters.category ? t.category[filters.category] : undefined;
  const set = (patch: Partial<VenueFilters>) => {
    onChange({ ...filters, ...patch });
    setSheet(null);
  };

  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.scroll}
        contentContainerStyle={styles.row}>
        <Chip
          label={location.state === 'loading' ? t.filter.locating : t.filter.nearby}
          icon="navigation"
          selected={location.state === 'on'}
          onPress={onToggleLocation}
        />
        <Chip label={t.filter.openNow} selected={filters.openNow} onPress={() => onChange({ ...filters, openNow: !filters.openNow })} />
        <Chip label={neighborhoodName ?? t.filter.neighborhood} selected={!!neighborhoodName} more onPress={() => setSheet('neighborhood')} />
        {!hideCategory && (
          <Chip label={categoryName ?? t.filter.category} selected={!!categoryName} more onPress={() => setSheet('category')} />
        )}
        <Chip
          label={filters.budget ? t.filter.budgetUpTo(filters.budget) : t.filter.budget}
          selected={!!filters.budget}
          more
          onPress={() => setSheet('budget')}
        />
      </ScrollView>

      <BottomSheet open={sheet === 'neighborhood'} title={t.filter.neighborhood} onClose={() => setSheet(null)}>
        <SheetOption label={t.filter.all} selected={filters.neighborhoodId === null} onPress={() => set({ neighborhoodId: null })} />
        {neighborhoods.data?.map((n) => (
          <SheetOption key={n.id} label={n.name} selected={filters.neighborhoodId === n.id} onPress={() => set({ neighborhoodId: n.id })} />
        ))}
      </BottomSheet>

      <BottomSheet open={sheet === 'category'} title={t.filter.category} onClose={() => setSheet(null)}>
        <SheetOption label={t.filter.all} selected={filters.category === null} onPress={() => set({ category: null })} />
        {CATEGORIES.map((c) => (
          <SheetOption key={c.category} label={t.category[c.category]} selected={filters.category === c.category} onPress={() => set({ category: c.category })} />
        ))}
      </BottomSheet>

      <BottomSheet open={sheet === 'budget'} title={t.filter.budgetSheet} onClose={() => setSheet(null)}>
        <SheetOption label={t.filter.all} selected={filters.budget === null} onPress={() => set({ budget: null })} />
        {BUDGETS.map((budget) => (
          <SheetOption key={budget} label={t.filter.budgetUpTo(budget)} selected={filters.budget === budget} onPress={() => set({ budget })} />
        ))}
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  // 세로로 늘어나지 않게 — 아래 목록이 남은 높이를 다 쓴다
  scroll: { flexGrow: 0 },
  row: { paddingHorizontal: screenPadding, paddingVertical: 10, gap: 6, alignItems: 'center' },
});
