import { request } from './client';

export type VenueCategory = 'BAR' | 'LOUNGE_BAR' | 'CLUB' | 'SOLO_BAR';
export type PriceType = 'FIXED' | 'RANGE' | 'VARIABLE' | 'FREE';

export type Price = {
  item: string;
  unit: string;
  type: PriceType;
  minWon: number | null;
  maxWon: number | null;
  /** 대표 메뉴 사진 (없으면 null) */
  photoUrl: string | null;
};

/** 별점. 리뷰가 5개 미만이면 average는 null */
export type Rating = { average: number | null; count: number };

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
  rating: Rating;
  /** 내가 세이브했는지 (로그인하지 않았으면 false) */
  saved: boolean;
};

export type VenueDetail = Omit<VenueSummary, 'thumbnailUrl' | 'distanceMeters'> & {
  address: string;
  bookingUrl: string | null;
  contactUrl: string | null;
  /** 매장 소개 (없으면 null) */
  description: string | null;
  phone: string | null;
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
  /** 최근 등록한 매장부터 (내 위치를 보내면 무시) */
  newest?: boolean;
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

/** 로그인했으면 내 세이브 여부도 함께 온다 */
export function getVenue(venueId: number) {
  return request<VenueDetail>(`/api/venues/${venueId}`, { auth: true });
}

export type TagCount = { value: string; label: string; count: number; /** 매장 특징 (리뷰한 사람의 30% 이상 + 3명 이상) */ feature: boolean };
export type AnswerCount = { value: string; label: string; count: number };
export type QuestionSummary = { value: string; label: string; answeredCount: number; answers: AnswerCount[] };

/** 매장 리뷰 요약: 별점 · 태그별 사람 수(많은 순) · 질문 답 요약 */
export type VenueReviews = {
  rating: Rating;
  tags: TagCount[];
  questions: QuestionSummary[];
  /** 내가 쓴 리뷰 (로그인하지 않았거나 안 썼으면 null) */
  myReview: MyReview | null;
};

export function getVenueReviews(venueId: number) {
  return request<VenueReviews>(`/api/venues/${venueId}/reviews`, { auth: true });
}

/** 세이브 · 세이브 취소 (로그인 필요). 같은 요청을 두 번 보내도 결과가 같다 */
export function setVenueSaved(venueId: number, saved: boolean) {
  return request<void>(`/api/venues/${venueId}/save`, { method: saved ? 'PUT' : 'DELETE', auth: true });
}

/** 내 세이브 (로그인 필요). 최근에 세이브한 순 */
export function getMySaves() {
  return request<VenueSummary[]>('/api/me/saves', { auth: true });
}

/** 내가 쓴 리뷰 한 개. 질문 답은 안 골랐으면 null */
export type MyReview = {
  venueId: number;
  venueName: string;
  rating: number;
  tags: string[];
  waitTime: string | null;
  companion: string | null;
  purpose: string | null;
  reservation: string | null;
  updatedAt: string;
};

/** 리뷰 쓰기 화면의 선택지: 태그 묶음 · 선택 질문. 글자는 서버가 정한다 */
export type ReviewOption = { value: string; label: string };
export type ReviewOptions = {
  maxTags: number;
  tagGroups: { value: string; label: string; tags: ReviewOption[] }[];
  questions: { value: ReviewQuestion; label: string; answers: ReviewOption[] }[];
};
export type ReviewQuestion = 'WAIT_TIME' | 'COMPANION' | 'PURPOSE' | 'RESERVATION';

export const REVIEW_OPTIONS_KEY = ['review-options'] as const;

export function getReviewOptions() {
  return request<ReviewOptions>('/api/review-options');
}

/** 리뷰 쓰기 · 고치기: 별점 1~5와 태그는 꼭, 질문 답은 null이어도 된다 */
export type ReviewInput = {
  rating: number;
  tags: string[];
  waitTime: string | null;
  companion: string | null;
  purpose: string | null;
  reservation: string | null;
};

export function writeReview(venueId: number, review: ReviewInput) {
  return request<MyReview>(`/api/venues/${venueId}/review`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(review),
    auth: true,
  });
}

export function deleteReview(venueId: number) {
  return request<void>(`/api/venues/${venueId}/review`, { method: 'DELETE', auth: true });
}

/** 내가 쓴 리뷰 (로그인 필요). 최근에 쓰거나 고친 순 */
export function getMyReviews() {
  return request<MyReview[]>('/api/me/reviews', { auth: true });
}

/** 세이브하면 ['venues']를 다시 받으므로, 내 세이브 · 리뷰도 그 아래 키로 둔다 */
export const MY_SAVES_KEY = ['venues', 'me', 'saves'] as const;
export const MY_REVIEWS_KEY = ['venues', 'me', 'reviews'] as const;

/** 이달의 밤플 한 자리: 순위 · 이번 달 받은 세이브 수 · 매장 */
export type HotPlace = { rank: number; monthlySaves: number; venue: VenueSummary };

/** 이달의 밤플: 서울 · 이번 달 세이브 minSaves개 이상 · 세이브 순 1~maxRank위. 기준을 넘은 곳이 없으면 places가 비어 있다 */
export type HotPlaces = { month: string; minSaves: number; maxRank: number; places: HotPlace[] };

/** category를 주면 그 업종 안에서 순위 */
export function getHotPlaces(category: VenueCategory | null = null) {
  return request<HotPlaces>('/api/venues/hot-places', { query: { category }, auth: true });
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
