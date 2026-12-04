import type { Hour, Price } from '@/api/venues';

import {
  closedDateText,
  distanceText,
  hourNoteText,
  hourText,
  mainPriceText,
  openStatusText,
  priceAmountText,
  venueMetaText,
} from './venue';

const price = (overrides: Partial<Price>): Price => ({
  item: '칵테일',
  unit: '한 잔',
  type: 'FIXED',
  minWon: 15000,
  maxWon: null,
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
    expect(openStatusText({ status: 'OPEN', time: '03:00', timeType: 'CLOSE' })).toBe('영업 중 · 03:00 마감');
    expect(openStatusText({ status: 'OPEN', time: '02:00', timeType: 'LAST_ORDER' })).toBe('영업 중 · 02:00 주문 마감');
    expect(openStatusText({ status: 'OPEN', time: '02:00', timeType: 'LAST_ENTRY' })).toBe('영업 중 · 02:00 입장 마감');
  });

  it('오픈 전 · 영업 종료 · 휴무', () => {
    expect(openStatusText({ status: 'BEFORE_OPEN', time: '20:00', timeType: 'OPEN' })).toBe('20:00 오픈');
    expect(openStatusText({ status: 'CLOSED', time: null, timeType: null })).toBe('영업 종료');
    expect(openStatusText({ status: 'DAY_OFF', time: null, timeType: null })).toBe('오늘 휴무');
  });

  it('영업시간이 없으면 문구도 없다', () => {
    expect(openStatusText(null)).toBeNull();
  });
});

describe('가격 문구', () => {
  it('가격 종류마다 다르게 쓴다', () => {
    expect(priceAmountText(price({}))).toBe('15,000원');
    expect(priceAmountText(price({ type: 'RANGE', maxWon: 20000 }))).toBe('15,000 ~ 20,000원');
    expect(priceAmountText(price({ type: 'RANGE', maxWon: 20000 }), true)).toBe('15,000원부터');
    expect(priceAmountText(price({ type: 'VARIABLE', minWon: null }))).toBe('변동 가격');
    expect(priceAmountText(price({ type: 'FREE', minWon: 0 }))).toBe('무료');
  });

  it('카드에는 첫 가격 한 줄, 없으면 가격 미등록', () => {
    expect(mainPriceText([price({ type: 'RANGE', maxWon: 20000 })])).toBe('칵테일 한 잔 15,000원부터');
    expect(mainPriceText([])).toBe('가격 미등록');
  });
});

describe('영업시간 문구', () => {
  it('자정을 넘기면 다음 요일을 붙인다', () => {
    expect(hourText(hour({}))).toBe('금요일 20:00 ~ 토요일 03:00');
    expect(hourText(hour({ day: '일', nextDay: true }))).toBe('일요일 20:00 ~ 월요일 03:00');
    expect(hourText(hour({ opens: '18:00', closes: '23:00', nextDay: false }))).toBe('금요일 18:00 ~ 23:00');
  });

  it('주문 · 입장 마감은 아래 작은 글씨로', () => {
    expect(hourNoteText(hour({ lastOrder: '02:30', lastEntry: '02:00' }))).toBe('02:30 주문 마감 · 02:00 입장 마감');
    expect(hourNoteText(hour({}))).toBeNull();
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
    expect(closedDateText('2026-12-07')).toBe('12월 7일 (월)');
  });
});
