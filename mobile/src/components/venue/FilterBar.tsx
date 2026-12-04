import Feather from '@expo/vector-icons/Feather';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { CATEGORIES, getNeighborhoods } from '@/api/venues';
import { BottomSheet, SheetOption } from '@/components/BottomSheet';
import { Touchable } from '@/components/Touchable';
import type { MyLocation } from '@/hooks/useMyLocation';
import { colors, screenPadding } from '@/theme';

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

type ChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: keyof typeof Feather.glyphMap;
  /** 누르면 고르는 시트가 열리는 칩 (아래 화살표) */
  more?: boolean;
};

function Chip({ label, selected, onPress, icon, more }: ChipProps) {
  const tint = selected ? colors.onAccent : colors.ink;
  return (
    <Touchable label={label} selected={selected} onPress={onPress} style={[styles.chip, selected && styles.selected]}>
      {icon && <Feather name={icon} size={13} color={tint} />}
      <Text style={[styles.label, { color: tint }]}>{label}</Text>
      {more && <Feather name="chevron-down" size={14} color={tint} />}
    </Touchable>
  );
}

const styles = StyleSheet.create({
  // 세로로 늘어나지 않게 — 아래 목록이 남은 높이를 다 쓴다
  scroll: { flexGrow: 0 },
  row: { paddingHorizontal: screenPadding, paddingVertical: 10, gap: 6, alignItems: 'center' },
  chip: {
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    borderRadius: 17,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.outline,
    backgroundColor: colors.background,
  },
  selected: { backgroundColor: colors.accent, borderColor: colors.accent },
  label: { fontSize: 13, fontWeight: '600' },
});
