import type { VenueCategory, VenueQuery } from '@/api/venues';
import type { MyLocation } from '@/hooks/useMyLocation';

/** 매장 목록 · 지도가 같이 쓰는 필터. 목록 ↔ 지도를 오가도 그대로 남는다. */
export type VenueFilters = {
  openNow: boolean;
  neighborhoodId: number | null;
  category: VenueCategory | null;
  budget: number | null;
};

export const EMPTY_FILTERS: VenueFilters = { openNow: false, neighborhoodId: null, category: null, budget: null };

/** 예산 칩: 최소 가격이 이 금액 이하인 매장 */
export const BUDGETS = [10_000, 20_000, 30_000, 50_000];

export const budgetLabel = (budget: number) => `${budget / 10_000}만 원 이하`;

/** 필터 + 검색어 + 내 위치 → API 조건 */
export function toVenueQuery(filters: VenueFilters, keyword: string, location: MyLocation): VenueQuery {
  return {
    openNow: filters.openNow || undefined,
    neighborhoodId: filters.neighborhoodId ?? undefined,
    category: filters.category ?? undefined,
    budget: filters.budget ?? undefined,
    keyword: keyword.trim() || undefined,
    ...(location.state === 'on' ? { latitude: location.latitude, longitude: location.longitude } : {}),
  };
}
