import type { VenueCategory, VenueSummary } from '@/api/venues';

export type SavedSort = 'recent' | 'name';

export const SAVED_SORTS: { sort: SavedSort; label: string }[] = [
  { sort: 'recent', label: '최근 저장순' },
  { sort: 'name', label: '이름순' },
];

type Filter = { category: VenueCategory | null; keyword: string; sort: SavedSort };

/** 세이브한 매장을 업종 · 검색어로 거르고 정렬한다. 서버는 최근 저장순으로 준다 */
export function filterSaved(venues: VenueSummary[], { category, keyword, sort }: Filter): VenueSummary[] {
  const word = keyword.trim().toLowerCase();
  const picked = venues.filter(
    (venue) =>
      (category === null || venue.category === category) &&
      (!word || venue.name.toLowerCase().includes(word) || venue.neighborhood.name.includes(word)),
  );
  return sort === 'name' ? [...picked].sort((a, b) => a.name.localeCompare(b.name, 'ko')) : picked;
}

/** "2026-12-03T05:00:00Z" → 서울 날짜 "2026.12.03" */
export function seoulDateText(iso: string): string {
  const seoul = new Date(Date.parse(iso) + 9 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${seoul.getUTCFullYear()}.${pad(seoul.getUTCMonth() + 1)}.${pad(seoul.getUTCDate())}`;
}
