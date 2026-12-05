import {
  addMonths,
  dateTile,
  dayHeaderText,
  eventDateText,
  eventTimeText,
  featuredDateText,
  groupByDate,
  monthGrid,
  monthRange,
  monthTitle,
  presetRange,
  repeatText,
  seoulToday,
  ticketDateText,
} from './event';
import { event } from '../i18n/event';

const ko = event.ko;
const en = event.en;

describe('행사 날짜 · 시각', () => {
  it('서버가 준 서울 시각을 그대로 읽는다', () => {
    expect(eventDateText('2026-12-04T22:00:00+09:00', ko)).toBe('12월 4일 (금)');
    expect(dateTile('2026-12-06T16:00:00+09:00', ko)).toEqual({ weekday: '일', day: 6 });
  });

  it('다음 날 끝나면 "다음 날"을 붙인다', () => {
    expect(eventTimeText('2026-12-04T22:00:00+09:00', '2026-12-05T04:00:00+09:00', ko)).toBe('22:00 ~ 다음 날 04:00');
    expect(eventTimeText('2026-12-04T19:30:00+09:00', '2026-12-04T22:30:00+09:00', ko)).toBe('19:30 ~ 22:30');
  });

  it('반복 요일 · 끝나는 날', () => {
    expect(repeatText({ weekdays: ['FRIDAY', 'SATURDAY'], repeatUntil: null }, ko)).toBe('매주 금 · 토');
    expect(repeatText({ weekdays: ['WEDNESDAY'], repeatUntil: '2026-12-31' }, ko)).toBe('매주 수 · 12월 31일까지');
    expect(repeatText({ weekdays: [], repeatUntil: null }, ko)).toBeNull();
  });

  it('영어', () => {
    expect(eventDateText('2026-12-04T22:00:00+09:00', en)).toBe('Fri, Dec 4');
    expect(dateTile('2026-12-06T16:00:00+09:00', en)).toEqual({ weekday: 'Sun', day: 6 });
    expect(eventTimeText('2026-12-04T22:00:00+09:00', '2026-12-05T04:00:00+09:00', en)).toBe('22:00 – 04:00 (next day)');
    expect(repeatText({ weekdays: ['WEDNESDAY', 'SUNDAY'], repeatUntil: '2026-12-31' }, en)).toBe('Every Wed · Sun · until Dec 31');
  });

  it('서울 날짜는 UTC 날짜와 다를 수 있다', () => {
    expect(seoulToday(new Date('2026-12-04T16:00:00Z'))).toBe('2026-12-05');
  });
});

describe('presetRange', () => {
  it('전체 일정: 오늘부터 31일 (해를 넘겨도)', () => {
    expect(presetRange('all', '2026-12-05')).toEqual({ from: '2026-12-05', to: '2027-01-04' });
  });

  it('오늘 · 이번 주', () => {
    expect(presetRange('today', '2026-12-04')).toEqual({ from: '2026-12-04', to: '2026-12-04' });
    expect(presetRange('week', '2026-12-30')).toEqual({ from: '2026-12-30', to: '2027-01-05' });
  });

  it('주말: 평일이면 다가오는 토 · 일, 토요일이면 오늘부터, 일요일이면 오늘만', () => {
    expect(presetRange('weekend', '2026-12-02')).toEqual({ from: '2026-12-05', to: '2026-12-06' });
    expect(presetRange('weekend', '2026-12-05')).toEqual({ from: '2026-12-05', to: '2026-12-06' });
    expect(presetRange('weekend', '2026-12-06')).toEqual({ from: '2026-12-06', to: '2026-12-06' });
  });
});

describe('날짜 묶기 · 글자', () => {
  it('자정을 넘겨 끝나는 행사는 시작한 날에 묶인다', () => {
    const groups = groupByDate([
      { startsAt: '2026-12-05T18:00:00+09:00' },
      { startsAt: '2026-12-05T22:30:00+09:00' },
      { startsAt: '2026-12-06T00:30:00+09:00' },
    ]);
    expect(groups.map((g) => [g.date, g.data.length])).toEqual([
      ['2026-12-05', 2],
      ['2026-12-06', 1],
    ]);
  });

  it('묶음 제목 · 티켓 날짜', () => {
    expect(dayHeaderText('2026-12-05', ko)).toBe('12월 5일 토요일');
    expect(dayHeaderText('2026-12-05', en)).toBe('Saturday, Dec 5');
    expect(ticketDateText('2026-12-05T23:00:00+09:00')).toBe('DEC 05 · SATURDAY');
    expect(ticketDateText('2027-01-01T01:00:00+09:00')).toBe('JAN 01 · FRIDAY');
    expect(featuredDateText('2026-12-05T23:00:00+09:00')).toBe('12.05 SAT · 23:00');
  });
});

describe('월간 달력', () => {
  it('달 넘기기 (해 바뀜 포함)', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2027-01', -1)).toBe('2026-12');
  });

  it('달 제목', () => {
    expect(monthTitle('2026-12', ko)).toBe('2026년 12월');
    expect(monthTitle('2027-01', en)).toBe('January 2027');
  });

  it('일요일부터 칸을 채운다', () => {
    const weeks = monthGrid('2026-12');
    expect(weeks[0]).toEqual([null, null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05']);
    expect(weeks[weeks.length - 1]).toEqual(['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', null, null]);
    expect(monthGrid('2027-02').flat().filter(Boolean)).toHaveLength(28);
  });

  it('점을 찍을 범위는 오늘 이후만', () => {
    expect(monthRange('2026-12', '2026-12-05')).toEqual({ from: '2026-12-05', to: '2026-12-31' });
    expect(monthRange('2027-01', '2026-12-05')).toEqual({ from: '2027-01-01', to: '2027-01-31' });
    expect(monthRange('2026-11', '2026-12-05')).toBeNull();
  });
});
