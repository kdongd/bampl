import type { Hour, OpenStatus, Price, VenueSummary } from '@/api/venues';
import type { Text } from '@/i18n';

type T = Text['venue']['format'];

/**
 * 영업 상태 문구.
 * 영업 중 · 03:00 마감 / 영업 중 · 02:00 주문 마감 / 20:00 오픈 / 영업 종료 / 오늘 휴무
 */
export function openStatusText(t: T, status: OpenStatus | null): string | null {
  if (!status) return null;
  switch (status.status) {
    case 'OPEN':
      return status.time && status.timeType ? t.openWith(t.until[status.timeType](status.time)) : t.state.OPEN;
    case 'BEFORE_OPEN':
      return status.time ? t.opensAt(status.time) : t.state.BEFORE_OPEN;
    case 'CLOSED':
    case 'DAY_OFF':
      return t.state[status.status];
  }
}

/**
 * 가격 금액 문구. compact는 카드처럼 좁은 곳 — 범위를 "~부터"로 줄인다.
 * 15,000원 / 15,000 ~ 20,000원 / 15,000원부터 / 변동 가격 / 무료
 */
export function priceAmountText(t: T, price: Price, compact = false): string {
  if (price.type === 'VARIABLE' || price.minWon === null) return t.variablePrice;
  if (price.type === 'FREE') return t.free;
  if (price.type === 'RANGE' && price.maxWon !== null) {
    return compact ? t.wonFrom(price.minWon) : t.wonRange(price.minWon, price.maxWon);
  }
  return t.won(price.minWon);
}

/** 카드의 대표 가격 한 줄: "칵테일 한 잔 15,000원부터", 없으면 "가격 미등록" */
export function mainPriceText(t: T, prices: Price[]): string {
  const [first] = prices;
  if (!first) return t.noPrice;
  return `${first.item} ${first.unit} ${priceAmountText(t, first, true)}`;
}

/** 요일("금")의 월요일부터 순서. 다음 요일은 +1 */
const dayIndex = (day: string) => WEEKDAYS.indexOf(day as (typeof WEEKDAYS)[number]);

/** 영업시간 문구: "금요일 20:00 ~ 토요일 03:00" / "금요일 18:00 ~ 23:00" */
export function hourText(t: T, hour: Hour): string {
  const index = dayIndex(hour.day);
  const closes = hour.nextDay ? `${t.dayNames[(index + 1) % 7]} ${hour.closes}` : hour.closes;
  return `${t.dayNames[index]} ${t.range(hour.opens, closes)}`;
}

/** 영업시간 아래 작은 글씨: "02:30 주문 마감 · 02:00 입장 마감" */
export function hourNoteText(t: T, hour: Hour): string | null {
  const notes = [hour.lastOrder && t.lastOrder(hour.lastOrder), hour.lastEntry && t.lastEntry(hour.lastEntry)].filter(Boolean);
  return notes.length ? notes.join(' · ') : null;
}

/** 거리: 420m / 1.2km */
export function distanceText(meters: number | null): string | null {
  if (meters === null) return null;
  if (meters < 1000) return `${meters}m`;
  return `${(meters / 1000).toFixed(1)}km`;
}

/** 카드 둘째 줄: "칵테일바 · 성수 · 420m" */
export function venueMetaText(venue: Pick<VenueSummary, 'categoryLabel' | 'neighborhood'> & { distanceMeters?: number | null }) {
  return [venue.categoryLabel, venue.neighborhood.name, distanceText(venue.distanceMeters ?? null)]
    .filter(Boolean)
    .join(' · ');
}

/** 휴무일: "2026-12-07" → "12월 7일 (월)" */
export function closedDateText(t: T, date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  return t.date(month, day, new Date(Date.UTC(year, month - 1, day)).getUTCDay());
}

export const WEEKDAYS = ['월', '화', '수', '목', '금', '토', '일'] as const;

/**
 * 지금 서울 기준 영업일의 요일 ("금").
 * 전날 영업이 자정을 넘겨 아직 이어지고 있으면 전날로 본다 — 토요일 새벽 2시에 금요일 20:00 ~ 다음날 03:00 영업 중이면 "금".
 */
export function businessWeekday(hours: Hour[], now = new Date()): (typeof WEEKDAYS)[number] {
  const seoul = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const today = WEEKDAYS[(seoul.getUTCDay() + 6) % 7];
  const yesterday = WEEKDAYS[(seoul.getUTCDay() + 5) % 7];
  const time = seoul.toISOString().slice(11, 16);
  const stillOpen = hours.some((hour) => hour.day === yesterday && hour.nextDay && time < hour.closes);
  return stillOpen ? yesterday : today;
}

/** 하루 영업시간 한 구간: "18:00 ~ 23:00" / "20:00 ~ 다음날 03:00" */
export function hourRangeText(t: T, hour: Hour): string {
  return hour.nextDay ? t.rangeNextDay(hour.opens, hour.closes) : t.range(hour.opens, hour.closes);
}

/** 월~일 영업시간. 영업하지 않는 요일은 ranges가 비어 있다 */
export function weekHours(
  t: T,
  hours: Hour[],
): { day: (typeof WEEKDAYS)[number]; ranges: string[]; notes: string[] }[] {
  return WEEKDAYS.map((day) => {
    const ofDay = hours.filter((hour) => hour.day === day);
    return {
      day,
      ranges: ofDay.map((hour) => hourRangeText(t, hour)),
      notes: ofDay.map((hour) => hourNoteText(t, hour)).filter((note): note is string => note !== null),
    };
  });
}

/** 별점 한 줄: "4.2 · 리뷰 15" / 리뷰가 5개 미만이면 "리뷰 3" / 없으면 null */
export function ratingText(t: T, rating: { average: number | null; count: number }): string | null {
  if (rating.count === 0) return null;
  return rating.average === null ? t.reviews(rating.count) : `${rating.average.toFixed(1)} · ${t.reviews(rating.count)}`;
}
