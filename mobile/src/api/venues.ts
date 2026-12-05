import { request } from './client';

export type VenueCategory = 'BAR' | 'LOUNGE_BAR' | 'CLUB' | 'SOLO_BAR';
export type PriceType = 'FIXED' | 'RANGE' | 'VARIABLE' | 'FREE';

export type Price = {
  item: string;
  unit: string;
  type: PriceType;
  minWon: number | null;
  maxWon: number | null;
};

export type Neighborhood = { id: number; name: string };

export type OpenState = 'OPEN' | 'BEFORE_OPEN' | 'CLOSED' | 'DAY_OFF';
export type OpenTimeType = 'OPEN' | 'CLOSE' | 'LAST_ORDER' | 'LAST_ENTRY';

/** 지금 영업 상태. time은 "03:00" 모양 */
export type OpenStatus = {
  status: OpenState;
  time: string | null;
  timeType: OpenTimeType | null;
};

/** 영업시간 한 구간. 자정을 넘기면 nextDay */
export type Hour = {
  day: string;
  opens: string;
  closes: string;
  nextDay: boolean;
  lastOrder: string | null;
  lastEntry: string | null;
};

export type VenueSummary = {
  id: number;
  name: string;
  category: VenueCategory;
  categoryLabel: string;
  neighborhood: Neighborhood;
  latitude: number | null;
  longitude: number | null;
  moods: string[];
  prices: Price[];
  thumbnailUrl: string | null;
  /** 영업시간 미등록이면 null */
  openStatus: OpenStatus | null;
  /** 내 위치를 보냈을 때만 */
  distanceMeters: number | null;
};

export type VenueDetail = Omit<VenueSummary, 'thumbnailUrl' | 'distanceMeters'> & {
  address: string;
  bookingUrl: string | null;
  contactUrl: string | null;
  photoUrls: string[];
  hours: Hour[];
  /** 오늘부터 2주 안의 휴무일 "2026-12-07" */
  closedDates: string[];
};

export type VenueList = {
  venues: VenueSummary[];
  /** 다음 페이지에 cursor로 그대로 보낼 값 */
  nextCursor: string | null;
};

export type VenueQuery = {
  neighborhoodId?: number;
  category?: VenueCategory;
  keyword?: string;
  priceUnit?: string;
  budget?: number;
  openNow?: boolean;
  latitude?: number;
  longitude?: number;
  south?: number;
  north?: number;
  west?: number;
  east?: number;
  cursor?: string;
  size?: number;
};

export function getVenues(query: VenueQuery = {}) {
  return request<VenueList>('/api/venues', { query });
}

export function getVenue(venueId: number) {
  return request<VenueDetail>(`/api/venues/${venueId}`);
}

export function getNeighborhoods() {
  return request<Neighborhood[]>('/api/neighborhoods');
}

/** 업종 순서 · 이름 (홈 바로가기 · 필터 칩이 같이 쓴다) */
export const CATEGORIES: { category: VenueCategory; label: string }[] = [
  { category: 'CLUB', label: '클럽' },
  { category: 'LOUNGE_BAR', label: '라운지바' },
  { category: 'BAR', label: '칵테일바' },
  { category: 'SOLO_BAR', label: '혼술바' },
];
