import type { Hour, OpenStatus, Price, VenueSummary } from '@/api/venues';

const TIME_SUFFIX = { CLOSE: '마감', LAST_ORDER: '주문 마감', LAST_ENTRY: '입장 마감', OPEN: '오픈' } as const;

/**
 * 영업 상태 문구.
 * 영업 중 · 03:00 마감 / 영업 중 · 02:00 주문 마감 / 20:00 오픈 / 영업 종료 / 오늘 휴무
 */
export function openStatusText(status: OpenStatus | null): string | null {
  if (!status) return null;
  switch (status.status) {
    case 'OPEN':
      return status.time && status.timeType
        ? `영업 중 · ${status.time} ${TIME_SUFFIX[status.timeType]}`
        : '영업 중';
    case 'BEFORE_OPEN':
      return status.time ? `${status.time} 오픈` : '영업 전';
    case 'CLOSED':
      return '영업 종료';
    case 'DAY_OFF':
      return '오늘 휴무';
  }
}

const won = (value: number) => `${value.toLocaleString('ko-KR')}원`;

/**
 * 가격 금액 문구. compact는 카드처럼 좁은 곳 — 범위를 "~부터"로 줄인다.
 * 15,000원 / 15,000 ~ 20,000원 / 15,000원부터 / 변동 가격 / 무료
 */
export function priceAmountText(price: Price, compact = false): string {
  if (price.type === 'VARIABLE' || price.minWon === null) return '변동 가격';
  if (price.type === 'FREE') return '무료';
  if (price.type === 'RANGE' && price.maxWon !== null) {
    return compact ? `${won(price.minWon)}부터` : `${price.minWon.toLocaleString('ko-KR')} ~ ${won(price.maxWon)}`;
  }
  return won(price.minWon);
}

/** 카드의 대표 가격 한 줄: "칵테일 한 잔 15,000원부터", 없으면 "가격 미등록" */
export function mainPriceText(prices: Price[]): string {
  const [first] = prices;
  if (!first) return '가격 미등록';
  return `${first.item} ${first.unit} ${priceAmountText(first, true)}`;
}

const NEXT_DAY: Record<string, string> = { 월: '화', 화: '수', 수: '목', 목: '금', 금: '토', 토: '일', 일: '월' };

/** 영업시간 문구: "금요일 20:00 ~ 토요일 03:00" / "금요일 18:00 ~ 23:00" */
export function hourText(hour: Hour): string {
  const closes = hour.nextDay ? `${NEXT_DAY[hour.day]}요일 ${hour.closes}` : hour.closes;
  return `${hour.day}요일 ${hour.opens} ~ ${closes}`;
}

/** 영업시간 아래 작은 글씨: "02:30 주문 마감 · 02:00 입장 마감" */
export function hourNoteText(hour: Hour): string | null {
  const notes = [
    hour.lastOrder && `${hour.lastOrder} 주문 마감`,
    hour.lastEntry && `${hour.lastEntry} 입장 마감`,
  ].filter(Boolean);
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
export function closedDateText(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  const weekday = '일월화수목금토'[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  return `${month}월 ${day}일 (${weekday})`;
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
export function hourRangeText(hour: Hour): string {
  return `${hour.opens} ~ ${hour.nextDay ? '다음날 ' : ''}${hour.closes}`;
}

/** 월~일 영업시간. 영업하지 않는 요일은 ranges가 비어 있다 */
export function weekHours(hours: Hour[]): { day: (typeof WEEKDAYS)[number]; ranges: string[]; notes: string[] }[] {
  return WEEKDAYS.map((day) => {
    const ofDay = hours.filter((hour) => hour.day === day);
    return {
      day,
      ranges: ofDay.map(hourRangeText),
      notes: ofDay.map(hourNoteText).filter((note): note is string => note !== null),
    };
  });
}

/** 별점 한 줄: "4.2 · 리뷰 15" / 리뷰가 5개 미만이면 "리뷰 3" / 없으면 null */
export function ratingText(rating: { average: number | null; count: number }): string | null {
  if (rating.count === 0) return null;
  return rating.average === null ? `리뷰 ${rating.count}` : `${rating.average.toFixed(1)} · 리뷰 ${rating.count}`;
}
