import { defineText } from './define';

const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** 검색 */
export const search = defineText({
  ko: {
    label: '매장 검색',
    placeholder: '매장명, 동네, 업종 검색',
    clear: '검색어 지우기',
    cancel: '취소',
    openWithKeyword: (keyword: string) => `검색어 ${keyword}, 검색 화면 열기`,
    /** 굵은 검색어 뒤에 붙는 말: "홍대 지도에서 모두 보기" */
    showAllOnMap: (keyword: string) => `${keyword} 지도에서 모두 보기`,
    showAllBefore: '',
    showAllAfter: ' 지도에서 모두 보기',
    noResults: '맞는 매장이 없어요. 다른 말로 찾아 보세요.',
    recent: '최근 검색어',
    clearRecent: '최근 검색어 모두 지우기',
    clearAll: '모두 지우기',
    searchWord: (word: string) => `${word} 검색`,
    removeWord: (word: string) => `${word} 지우기`,
    newVenues: '새로 들어온 매장',
    hotTitle: '이달의 밤플',
    /** month는 1~12 */
    hotBasis: (month: number) => `${month}월 세이브 기준`,
    hotItem: (rank: number, name: string) => `${rank}위 ${name} 상세`,
  },
  en: {
    label: 'Search places',
    placeholder: 'Search by name, area, or type',
    clear: 'Clear search',
    cancel: 'Cancel',
    openWithKeyword: (keyword: string) => `Search: ${keyword}, open search`,
    showAllOnMap: (keyword: string) => `See all “${keyword}” on map`,
    showAllBefore: 'See all “',
    showAllAfter: '” on map',
    noResults: 'No matching places. Try different words.',
    recent: 'Recent searches',
    clearRecent: 'Clear all recent searches',
    clearAll: 'Clear all',
    searchWord: (word: string) => `Search ${word}`,
    removeWord: (word: string) => `Remove ${word}`,
    newVenues: 'New arrivals',
    hotTitle: 'Top of the Month',
    hotBasis: (month: number) => `By saves in ${EN_MONTHS[month - 1]}`,
    hotItem: (rank: number, name: string) => `No. ${rank} ${name} details`,
  },
});
