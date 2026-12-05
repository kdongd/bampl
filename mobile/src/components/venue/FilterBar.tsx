import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { CATEGORIES, getNeighborhoods } from '@/api/venues';
import { BottomSheet, SheetOption } from '@/components/BottomSheet';
import { Chip } from '@/components/Chip';
import type { MyLocation } from '@/hooks/useMyLocation';
import { screenPadding } from '@/theme';

import { BUDGETS, budgetLabel, type VenueFilters } from './filters';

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
  const [sheet, setSheet] = useState<SheetKind>(null);
  const neighborhoods = useQuery({ queryKey: ['neighborhoods'], queryFn: getNeighborhoods, staleTime: Infinity });

  const neighborhoodName = neighborhoods.data?.find((n) => n.id === filters.neighborhoodId)?.name;
  const categoryName = CATEGORIES.find((c) => c.category === filters.category)?.label;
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
          label={location.state === 'loading' ? '위치 찾는 중' : '가까운 순'}
          icon="navigation"
          selected={location.state === 'on'}
          onPress={onToggleLocation}
        />
        <Chip label="영업 중" selected={filters.openNow} onPress={() => onChange({ ...filters, openNow: !filters.openNow })} />
        <Chip label={neighborhoodName ?? '동네'} selected={!!neighborhoodName} more onPress={() => setSheet('neighborhood')} />
        {!hideCategory && (
          <Chip label={categoryName ?? '업종'} selected={!!categoryName} more onPress={() => setSheet('category')} />
        )}
        <Chip
          label={filters.budget ? budgetLabel(filters.budget) : '예산'}
          selected={!!filters.budget}
          more
          onPress={() => setSheet('budget')}
        />
      </ScrollView>

      <BottomSheet open={sheet === 'neighborhood'} title="동네" onClose={() => setSheet(null)}>
        <SheetOption label="전체" selected={filters.neighborhoodId === null} onPress={() => set({ neighborhoodId: null })} />
        {neighborhoods.data?.map((n) => (
          <SheetOption key={n.id} label={n.name} selected={filters.neighborhoodId === n.id} onPress={() => set({ neighborhoodId: n.id })} />
        ))}
      </BottomSheet>

      <BottomSheet open={sheet === 'category'} title="업종" onClose={() => setSheet(null)}>
        <SheetOption label="전체" selected={filters.category === null} onPress={() => set({ category: null })} />
        {CATEGORIES.map((c) => (
          <SheetOption key={c.category} label={c.label} selected={filters.category === c.category} onPress={() => set({ category: c.category })} />
        ))}
      </BottomSheet>

      <BottomSheet open={sheet === 'budget'} title="예산 (가장 싼 메뉴 기준)" onClose={() => setSheet(null)}>
        <SheetOption label="전체" selected={filters.budget === null} onPress={() => set({ budget: null })} />
        {BUDGETS.map((budget) => (
          <SheetOption key={budget} label={budgetLabel(budget)} selected={filters.budget === budget} onPress={() => set({ budget })} />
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
