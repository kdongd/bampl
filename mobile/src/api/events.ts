import { request } from './client';
import type { Neighborhood } from './venues';

export type EventCategory = 'PARTY_DJ' | 'ROTATION_DATING' | 'TASTING_CLASS' | 'LIVE_POPUP';

/** 행사 장소. venueId가 있으면 밤플 매장 (매장 상세로 이동) */
export type EventPlace = { venueId: number | null; name: string; address: string | null; neighborhood: Neighborhood };

/** 목록 한 칸 — 행사 한 회차. 시각은 "2026-12-04T22:00:00+09:00" 모양 (서울 시간) */
export type EventOccurrence = {
  eventId: number;
  title: string;
  category: EventCategory;
  categoryLabel: string;
  posterUrl: string | null;
  startsAt: string;
  endsAt: string;
  place: EventPlace;
};

export type EventList = { events: EventOccurrence[]; nextCursor: string | null };

export type EventDetail = {
  id: number;
  title: string;
  category: EventCategory;
  categoryLabel: string;
  posterUrl: string | null;
  bookingUrl: string | null;
  place: EventPlace;
  upcoming: { startsAt: string; endsAt: string }[];
  weekdays: ('MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY')[];
  repeatUntil: string | null;
  /** 내가 저장했는지 (로그인하지 않았으면 false) */
  saved: boolean;
};

/** 내가 저장한 행사 한 칸: 다음 회차(다 끝났으면 마지막 회차) + 끝났는지 */
export type SavedEvent = EventOccurrence & { ended: boolean };

export type EventQuery = {
  from?: string;
  to?: string;
  category?: EventCategory | null;
  neighborhoodId?: number | null;
  cursor?: string;
  size?: number;
};

export const getThisWeekEvents = () => request<EventOccurrence[]>('/api/events/this-week');

export const getEvents = (query: EventQuery) => request<EventList>('/api/events', { query });

/** 범위 안에서 행사가 있는 날짜들 ("2026-12-05"). 월간 달력의 점에 쓴다 */
export async function getEventDates(query: Omit<EventQuery, 'cursor' | 'size'>): Promise<Set<string>> {
  const dates = new Set<string>();
  let cursor: string | undefined;
  do {
    const page = await getEvents({ ...query, cursor, size: 100 });
    page.events.forEach((event) => dates.add(event.startsAt.slice(0, 10)));
    cursor = page.nextCursor ?? undefined;
  } while (cursor);
  return dates;
}

export const getEvent = (eventId: number) => request<EventDetail>(`/api/events/${eventId}`, { auth: true });

/** 행사 저장 · 저장 취소 (로그인 필요). 같은 요청을 두 번 보내도 결과가 같다 */
export const setEventSaved = (eventId: number, saved: boolean) =>
  request<void>(`/api/events/${eventId}/save`, { method: saved ? 'PUT' : 'DELETE', auth: true });

/** 내가 저장한 행사: 다가오는 행사 가까운 순, 그 뒤에 끝난 행사 */
export const getMySavedEvents = () => request<SavedEvent[]>('/api/me/event-saves', { auth: true });

/** 행사를 저장하면 ['events']를 다시 받으므로 그 아래 키로 둔다 */
export const MY_EVENT_SAVES_KEY = ['events', 'me', 'saves'] as const;

/** 행사 종류 순서 · 이름 */
export const EVENT_CATEGORIES: { category: EventCategory; label: string }[] = [
  { category: 'PARTY_DJ', label: '파티 · DJ' },
  { category: 'ROTATION_DATING', label: '로테이션 소개팅' },
  { category: 'TASTING_CLASS', label: '시음회 · 클래스' },
  { category: 'LIVE_POPUP', label: '라이브 · 팝업' },
];
