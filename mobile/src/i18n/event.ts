import { defineText } from './define';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_FULL = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** 행사 */
export const event = defineText({
  ko: {
    /** 일요일부터 */
    weekdays: ['일', '월', '화', '수', '목', '금', '토'],
    weekdaysFull: ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'],
    /** "12월 4일 (금)" */
    date: (month: number, day: number, weekday: string) => `${month}월 ${day}일 (${weekday})`,
    /** "12월 9일" */
    shortDate: (month: number, day: number) => `${month}월 ${day}일`,
    /** "12월 5일 토요일" */
    dayHeader: (month: number, day: number, weekday: string) => `${month}월 ${day}일 ${weekday}`,
    /** "22:00 ~ 다음 날 04:00" */
    timeRange: (start: string, end: string, nextDay: boolean) => `${start} ~ ${nextDay ? '다음 날 ' : ''}${end}`,
    /** "매주 금 · 토" */
    weekly: (days: string) => `매주 ${days}`,
    /** "12월 31일까지" */
    until: (month: number, day: number) => `${month}월 ${day}일까지`,
    /** "2026년 12월" */
    monthTitle: (year: number, month: number) => `${year}년 ${month}월`,
    presets: { all: '전체 일정', today: '오늘', week: '이번 주', weekend: '주말' },
    /** 종류 칩은 자리가 좁아 짧은 이름 */
    categoryChips: { PARTY_DJ: '파티 · DJ', ROTATION_DATING: '소개팅', LIVE_POPUP: '라이브', TASTING_CLASS: '클래스' },
    all: '전체',
    neighborhood: '동네',
    pickDate: '달력에서 날짜 고르기',
    today: '오늘',
    count: (n: number) => `행사 ${n}개`,
    upcomingTitle: '다가오는 이벤트',
    loadError: '행사를 불러오지 못했어요.',
    empty: '선택한 조건의 행사가 없어요.',
    resetFilters: '필터 초기화',
    calendar: {
      title: '날짜 고르기',
      prev: '이전 달',
      next: '다음 달',
      today: ' 오늘',
      hasEvents: ', 행사 있음',
    },
    detail: {
      title: '행사',
      notFound: '지금은 볼 수 없는 행사예요.',
      loadError: '행사 정보를 불러오지 못했어요.',
      save: '행사 저장',
      unsave: '행사 저장 취소',
      viewVenue: (name: string) => `${name} 매장 보기`,
      booking: '예매하기',
      upcoming: '다가오는 날짜',
      ended: '끝난 행사예요.',
    },
    cardDetail: (summary: string) => `${summary} 상세`,
    endedPrefix: '끝난 행사 · ',
    saveOf: (title: string) => `${title} 저장`,
    unsaveOf: (title: string) => `${title} 저장 취소`,
  },
  en: {
    weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    weekdaysFull: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    date: (month: number, day: number, weekday: string) => `${weekday}, ${MONTHS[month - 1]} ${day}`,
    shortDate: (month: number, day: number) => `${MONTHS[month - 1]} ${day}`,
    dayHeader: (month: number, day: number, weekday: string) => `${weekday}, ${MONTHS[month - 1]} ${day}`,
    timeRange: (start: string, end: string, nextDay: boolean) => `${start} – ${end}${nextDay ? ' (next day)' : ''}`,
    weekly: (days: string) => `Every ${days}`,
    until: (month: number, day: number) => `until ${MONTHS[month - 1]} ${day}`,
    monthTitle: (year: number, month: number) => `${MONTHS_FULL[month - 1]} ${year}`,
    presets: { all: 'All dates', today: 'Today', week: 'This week', weekend: 'Weekend' },
    categoryChips: { PARTY_DJ: 'Party · DJ', ROTATION_DATING: 'Dating', LIVE_POPUP: 'Live', TASTING_CLASS: 'Class' },
    all: 'All',
    neighborhood: 'Area',
    pickDate: 'Pick a date on the calendar',
    today: 'Today',
    count: (n: number) => `${n} ${n === 1 ? 'event' : 'events'}`,
    upcomingTitle: 'Upcoming Events',
    loadError: "Couldn't load events.",
    empty: 'No events match your filters.',
    resetFilters: 'Reset filters',
    calendar: {
      title: 'Pick a Date',
      prev: 'Previous month',
      next: 'Next month',
      today: ', today',
      hasEvents: ', has events',
    },
    detail: {
      title: 'Event',
      notFound: "This event isn't available right now.",
      loadError: "Couldn't load this event.",
      save: 'Save event',
      unsave: 'Unsave event',
      viewVenue: (name: string) => `View ${name}`,
      booking: 'Get tickets',
      upcoming: 'Upcoming Dates',
      ended: 'This event has ended.',
    },
    cardDetail: (summary: string) => `${summary}, details`,
    endedPrefix: 'Ended · ',
    saveOf: (title: string) => `Save ${title}`,
    unsaveOf: (title: string) => `Unsave ${title}`,
  },
});
