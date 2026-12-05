import type { ReactNode } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { CATEGORIES, type VenueCategory } from '@/api/venues';
import { Chip } from '@/components/Chip';
import { useText } from '@/i18n';
import { screenPadding } from '@/theme';

type Props = {
  value: VenueCategory | null;
  onChange: (category: VenueCategory | null) => void;
  /** 업종 칩 뒤에 이어 붙일 칩 (예: 동네) */
  children?: ReactNode;
};

/** 업종 칩 줄: 전체 · 클럽 · 라운지바 · 칵테일바 · 혼술바 (NEW · 매장 탐색이 같이 쓴다) */
export function CategoryChips({ value, onChange, children }: Props) {
  const t = useText().venue;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll} contentContainerStyle={styles.row}>
      <Chip label={t.filter.all} selected={value === null} onPress={() => onChange(null)} />
      {CATEGORIES.map((c) => (
        <Chip key={c.category} label={t.category[c.category]} selected={value === c.category} onPress={() => onChange(c.category)} />
      ))}
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // 세로로 늘어나지 않게 — 아래 목록이 남은 높이를 다 쓴다
  scroll: { flexGrow: 0, flexShrink: 0 },
  row: { paddingHorizontal: screenPadding, paddingVertical: 10, gap: 6, alignItems: 'center' },
});
