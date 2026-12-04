import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import { EMPTY_FILTERS, type VenueFilters } from '@/components/venue/filters';
import { useMyLocation, type MyLocation } from '@/hooks/useMyLocation';

type VenueSearch = {
  filters: VenueFilters;
  setFilters: (filters: VenueFilters) => void;
  keyword: string;
  setKeyword: (keyword: string) => void;
  location: MyLocation;
  /** 가까운 순 켜기 ↔ 끄기 */
  toggleLocation: () => void;
};

const Context = createContext<VenueSearch | null>(null);

/**
 * 매장 탐색(목록)과 지도가 같이 쓰는 검색 상태.
 * 앱 맨 위에 두어서 목록 ↔ 지도를 오가도 필터 · 검색어 · 내 위치가 그대로 남는다.
 */
export function VenueSearchProvider({ children }: { children: ReactNode }) {
  const [filters, setFilters] = useState<VenueFilters>(EMPTY_FILTERS);
  const [keyword, setKeyword] = useState('');
  const { location, turnOn, turnOff } = useMyLocation();

  const value = useMemo(
    () => ({
      filters,
      setFilters,
      keyword,
      setKeyword,
      location,
      toggleLocation: () => (location.state === 'on' || location.state === 'loading' ? turnOff() : void turnOn()),
    }),
    [filters, keyword, location, turnOn, turnOff],
  );

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useVenueSearch(): VenueSearch {
  const value = useContext(Context);
  if (!value) throw new Error('VenueSearchProvider 안에서만 쓸 수 있어요.');
  return value;
}
