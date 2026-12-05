import type { Hour, Price } from '@/api/venues';
import { venue as venueText } from '@/i18n/venue';

import {
  businessWeekday,
  hourRangeText,
  ratingText,
  weekHours,
  closedDateText,
  distanceText,
  hourNoteText,
  hourText,
  mainPriceText,
  openStatusText,
  priceAmountText,
  venueMetaText,
} from './venue';

const t = venueText.ko.format;
const en = venueText.en.format;

const price = (overrides: Partial<Price>): Price => ({
  item: '칵테일',
  unit: '한 잔',
  type: 'FIXED',
  minWon: 15000,
  maxWon: null,
  photoUrl: null,
  ...overrides,
});

const hour = (overrides: Partial<Hour>): Hour => ({
  day: '금',
  opens: '20:00',
  closes: '03:00',
  nextDay: true,
  lastOrder: null,
  lastEntry: null,
  ...overrides,
});

describe('openStatusText', () => {
  it('영업 중이면 마감 종류까지 붙인다', () => {
    expect(openStatusText(t, { status: 'OPEN', time: '03:00', timeType: 'CLOSE' })).toBe('영업 중 · 03:00 마감');
    expect(openStatusText(t, { status: 'OPEN', time: '02:00', timeType: 'LAST_ORDER' })).toBe('영업 중 · 02:00 주문 마감');
    expect(openStatusText(t, { status: 'OPEN', time: '02:00', timeType: 'LAST_ENTRY' })).toBe('영업 중 · 02:00 입장 마감');
  });

  it('오픈 전 · 영업 종료 · 휴무', () => {
    expect(openStatusText(t, { status: 'BEFORE_OPEN', time: '20:00', timeType: 'OPEN' })).toBe('20:00 오픈');
    expect(openStatusText(t, { status: 'CLOSED', time: null, timeType: null })).toBe('영업 종료');
    expect(openStatusText(t, { status: 'DAY_OFF', time: null, timeType: null })).toBe('오늘 휴무');
  });

  it('영업시간이 없으면 문구도 없다', () => {
    expect(openStatusText(t, null)).toBeNull();
  });
});

describe('가격 문구', () => {
  it('가격 종류마다 다르게 쓴다', () => {
    expect(priceAmountText(t, price({}))).toBe('15,000원');
    expect(priceAmountText(t, price({ type: 'RANGE', maxWon: 20000 }))).toBe('15,000 ~ 20,000원');
    expect(priceAmountText(t, price({ type: 'RANGE', maxWon: 20000 }), true)).toBe('15,000원부터');
    expect(priceAmountText(t, price({ type: 'VARIABLE', minWon: null }))).toBe('변동 가격');
    expect(priceAmountText(t, price({ type: 'FREE', minWon: 0 }))).toBe('무료');
  });

  it('카드에는 첫 가격 한 줄, 없으면 가격 미등록', () => {
    expect(mainPriceText(t, [price({ type: 'RANGE', maxWon: 20000 })])).toBe('칵테일 한 잔 15,000원부터');
    expect(mainPriceText(t, [])).toBe('가격 미등록');
  });
});

describe('영업시간 문구', () => {
  it('자정을 넘기면 다음 요일을 붙인다', () => {
    expect(hourText(t, hour({}))).toBe('금요일 20:00 ~ 토요일 03:00');
    expect(hourText(t, hour({ day: '일', nextDay: true }))).toBe('일요일 20:00 ~ 월요일 03:00');
    expect(hourText(t, hour({ opens: '18:00', closes: '23:00', nextDay: false }))).toBe('금요일 18:00 ~ 23:00');
  });

  it('주문 · 입장 마감은 아래 작은 글씨로', () => {
    expect(hourNoteText(t, hour({ lastOrder: '02:30', lastEntry: '02:00' }))).toBe('02:30 주문 마감 · 02:00 입장 마감');
    expect(hourNoteText(t, hour({}))).toBeNull();
  });
});

describe('거리 · 카드 정보 · 휴무일', () => {
  it('1km가 넘으면 km로', () => {
    expect(distanceText(420)).toBe('420m');
    expect(distanceText(1240)).toBe('1.2km');
    expect(distanceText(null)).toBeNull();
  });

  it('업종 · 동네 · 거리를 이어 쓴다', () => {
    const neighborhood = { id: 1, name: '성수' };
    expect(venueMetaText({ categoryLabel: '칵테일바', neighborhood, distanceMeters: 420 })).toBe('칵테일바 · 성수 · 420m');
    expect(venueMetaText({ categoryLabel: '칵테일바', neighborhood })).toBe('칵테일바 · 성수');
  });

  it('휴무일은 월 · 일 · 요일로', () => {
    expect(closedDateText(t, '2026-12-07')).toBe('12월 7일 (월)');
  });
});

describe('매장 상세 영업시간 · 별점', () => {
  const hour = (day: string, opens: string, closes: string, nextDay: boolean): Hour => ({
    day,
    opens,
    closes,
    nextDay,
    lastOrder: null,
    lastEntry: null,
  });

  it('전날 영업이 자정을 넘겨 이어지는 동안만 전날로 본다', () => {
    const hours = [hour('금', '20:00', '03:00', true), hour('토', '18:00', '00:00', false)];
    expect(businessWeekday(hours, new Date('2026-12-04T13:00:00+09:00'))).toBe('금');
    expect(businessWeekday(hours, new Date('2026-12-05T02:00:00+09:00'))).toBe('금');
    expect(businessWeekday(hours, new Date('2026-12-05T03:00:00+09:00'))).toBe('토');
    // 토요일 영업은 자정에 끝나서 일요일 새벽은 일요일
    expect(businessWeekday(hours, new Date('2026-12-06T01:00:00+09:00'))).toBe('일');
  });

  it('자정을 넘기면 다음날을 붙이고 쉬는 요일은 비운다', () => {
    expect(hourRangeText(t, hour('금', '20:00', '03:00', true))).toBe('20:00 ~ 다음날 03:00');
    const week = weekHours(t, [hour('금', '20:00', '03:00', true), { ...hour('토', '18:00', '23:00', false), lastOrder: '22:30' }]);
    expect(week).toHaveLength(7);
    expect(week[0]).toEqual({ day: '월', ranges: [], notes: [] });
    expect(week[5]).toEqual({ day: '토', ranges: ['18:00 ~ 23:00'], notes: ['22:30 주문 마감'] });
  });

  it('별점은 리뷰 5개부터 보인다', () => {
    expect(ratingText(t, { average: 4.2, count: 15 })).toBe('4.2 · 리뷰 15');
    expect(ratingText(t, { average: 4, count: 5 })).toBe('4.0 · 리뷰 5');
    expect(ratingText(t, { average: null, count: 3 })).toBe('리뷰 3');
    expect(ratingText(t, { average: null, count: 0 })).toBeNull();
  });
});

describe('영어 문구', () => {
  it('영업 상태', () => {
    expect(openStatusText(en, { status: 'OPEN', time: '03:00', timeType: 'CLOSE' })).toBe('Open · closes 03:00');
    expect(openStatusText(en, { status: 'OPEN', time: '02:00', timeType: 'LAST_ORDER' })).toBe('Open · last order 02:00');
    expect(openStatusText(en, { status: 'BEFORE_OPEN', time: '20:00', timeType: 'OPEN' })).toBe('Opens 20:00');
    expect(openStatusText(en, { status: 'DAY_OFF', time: null, timeType: null })).toBe('Closed today');
  });

  it('영업시간 · 휴무일 · 가격 · 별점', () => {
    expect(hourText(en, hour({ day: '일', nextDay: true }))).toBe('Sunday 20:00 – Monday 03:00');
    expect(hourRangeText(en, hour({}))).toBe('20:00 – 03:00 (next day)');
    expect(hourNoteText(en, hour({ lastOrder: '02:30', lastEntry: '02:00' }))).toBe('Last order 02:30 · Last entry 02:00');
    expect(closedDateText(en, '2026-12-07')).toBe('Mon, Dec 7');
    expect(priceAmountText(en, price({ type: 'RANGE', maxWon: 20000 }))).toBe('₩15,000–20,000');
    expect(mainPriceText(en, [price({ type: 'RANGE', maxWon: 20000 })])).toBe('칵테일 한 잔 from ₩15,000');
    expect(ratingText(en, { average: 4.2, count: 15 })).toBe('4.2 · 15 reviews');
    expect(ratingText(en, { average: null, count: 1 })).toBe('1 review');
  });
});
