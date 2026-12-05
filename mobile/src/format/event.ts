import type { EventDetail } from '@/api/events';
import type { Text } from '@/i18n';

type EventText = Text['event'];

/** "2026-12-04" → 요일 숫자 (일 0 ~ 토 6). 폰 시간대와 상관없이 날짜만 본다 */
function weekdayOf(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** 서버가 준 서울 시각 "2026-12-04T22:00:00+09:00"에서 날짜 · 시각을 그대로 꺼낸다 */
const datePart = (iso: string) => iso.slice(0, 10);
const timePart = (iso: string) => iso.slice(11, 16);

/** "2026-12-04" → 달 · 날 숫자 */
const monthNumber = (date: string) => Number(date.slice(5, 7));
const dayNumber = (date: string) => Number(date.slice(8, 10));

/** 날짜 타일: { weekday: '금', day: 4 } */
export function dateTile(iso: string, t: EventText): { weekday: string; day: number } {
  const date = datePart(iso);
  return { weekday: t.weekdays[weekdayOf(date)], day: dayNumber(date) };
}

/** "12월 4일 (금)" */
export function eventDateText(iso: string, t: EventText): string {
  const date = datePart(iso);
  return t.date(monthNumber(date), dayNumber(date), t.weekdays[weekdayOf(date)]);
}

/** "22:00 ~ 04:00" — 다음 날 끝나면 "~ 다음 날 04:00" */
export function eventTimeText(startsAt: string, endsAt: string, t: EventText): string {
  const nextDay = datePart(endsAt) !== datePart(startsAt);
  return t.timeRange(timePart(startsAt), timePart(endsAt), nextDay);
}

/** 서버 요일 이름 → 요일 숫자 (일 0 ~ 토 6) */
const WEEKDAY_INDEX: Record<EventDetail['weekdays'][number], number> = {
  MONDAY: 1,
  TUESDAY: 2,
  WEDNESDAY: 3,
  THURSDAY: 4,
  FRIDAY: 5,
  SATURDAY: 6,
  SUNDAY: 0,
};

/** "매주 금 · 토" (+ "12월 31일까지"). 한 번만 열리면 null */
export function repeatText(event: Pick<EventDetail, 'weekdays' | 'repeatUntil'>, t: EventText): string | null {
  if (!event.weekdays.length) return null;
  const days = t.weekly(event.weekdays.map((day) => t.weekdays[WEEKDAY_INDEX[day]]).join(' · '));
  if (!event.repeatUntil) return days;
  return `${days} · ${t.until(monthNumber(event.repeatUntil), dayNumber(event.repeatUntil))}`;
}

/** 서버가 한 번에 주는 최대 날짜 수 */
const MAX_RANGE_DAYS = 31;

export type DatePreset = 'all' | 'today' | 'week' | 'weekend';

export const DATE_PRESETS: DatePreset[] = ['all', 'today', 'week', 'weekend'];

/** "2026-12-04" 형식으로 하루씩 더하기 */
export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** 서울 오늘 날짜 "2026-12-04" */
export function seoulToday(now = new Date()): string {
  return new Date(now.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/**
 * 날짜 칩 → 서버에 보낼 날짜 범위.
 * 전체 일정: 오늘부터 서버가 한 번에 주는 최대 31일 · 오늘: 오늘 하루 · 이번 주: 오늘부터 7일
 * 주말: 다가오는 토 · 일 (토 · 일이면 오늘부터 일요일까지)
 */
export function presetRange(preset: DatePreset, today: string): { from: string; to: string } {
  if (preset === 'all') return { from: today, to: addDays(today, MAX_RANGE_DAYS - 1) };
  if (preset === 'today') return { from: today, to: today };
  if (preset === 'week') return { from: today, to: addDays(today, 6) };
  const weekday = weekdayOf(today);
  if (weekday === 0) return { from: today, to: today };
  if (weekday === 6) return { from: today, to: addDays(today, 1) };
  const saturday = addDays(today, 6 - weekday);
  return { from: saturday, to: addDays(saturday, 1) };
}

const WEEKDAY_EN = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
const MONTH_EN = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/** "12월 9일" */
export function shortDateText(date: string, t: EventText): string {
  return t.shortDate(monthNumber(date), dayNumber(date));
}

/** 목록 날짜 묶음 제목: "12월 5일 토요일" */
export function dayHeaderText(date: string, t: EventText): string {
  return t.dayHeader(monthNumber(date), dayNumber(date), t.weekdaysFull[weekdayOf(date)]);
}

/** HOT NOW 카드: "12.05 SAT · 23:00" */
export function featuredDateText(iso: string): string {
  const date = datePart(iso);
  return `${date.slice(5, 7)}.${date.slice(8, 10)} ${WEEKDAY_EN[weekdayOf(date)].slice(0, 3)} · ${timePart(iso)}`;
}

/** 티켓 카드 아래 줄: "DEC 05 · SATURDAY" */
export function ticketDateText(iso: string): string {
  const date = datePart(iso);
  return `${MONTH_EN[Number(date.slice(5, 7)) - 1]} ${date.slice(8, 10)} · ${WEEKDAY_EN[weekdayOf(date)]}`;
}

/**
 * 회차를 시작한 날짜끼리 묶는다. 자정을 넘겨 끝나는 행사도 시작한 날에 들어간다.
 * 서버가 시작 시각 순으로 주므로 순서는 그대로 둔다.
 */
export function groupByDate<T extends { startsAt: string }>(items: T[]): { date: string; data: T[] }[] {
  const groups: { date: string; data: T[] }[] = [];
  for (const item of items) {
    const date = datePart(item.startsAt);
    const last = groups[groups.length - 1];
    if (last?.date === date) last.data.push(item);
    else groups.push({ date, data: [item] });
  }
  return groups;
}

/** 달: "2026-12" */
export type Month = string;

export const monthOf = (date: string): Month => date.slice(0, 7);

/** "2026-12" + 1 → "2027-01" */
export function addMonths(month: Month, months: number): Month {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + months, 1)).toISOString().slice(0, 7);
}

/** "2026년 12월" */
export function monthTitle(month: Month, t: EventText): string {
  return t.monthTitle(Number(month.slice(0, 4)), Number(month.slice(5, 7)));
}

function lastDayOf(month: Month): string {
  return addDays(`${addMonths(month, 1)}-01`, -1);
}

/** 달력 칸: 일요일부터 한 주씩. 그 달이 아닌 칸은 null */
export function monthGrid(month: Month): (string | null)[][] {
  const first = `${month}-01`;
  const days = Number(lastDayOf(month).slice(8, 10));
  const cells: (string | null)[] = Array(weekdayOf(first)).fill(null);
  for (let i = 0; i < days; i++) cells.push(addDays(first, i));
  while (cells.length % 7) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

/** 달력에 점을 찍으려고 서버에 물을 범위: 그 달에서 오늘 이후만. 다 지난 달이면 null */
export function monthRange(month: Month, today: string): { from: string; to: string } | null {
  const last = lastDayOf(month);
  if (last < today) return null;
  const first = `${month}-01`;
  return { from: first < today ? today : first, to: last };
}
