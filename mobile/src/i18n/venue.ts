import type { OpenState, OpenTimeType, VenueCategory } from '@/api/venues';

import { defineText } from './define';

const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const EN_DAYS_FROM_SUNDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const reviewsEn = (count: number) => `${count} ${count === 1 ? 'review' : 'reviews'}`;

/** 매장 상세 · 목록 · 필터 · 지도 */
export const venue = defineText({
  ko: {
    title: '매장',
    notAvailable: '지금은 볼 수 없는 매장이에요.',
    loadError: '매장 정보를 불러오지 못했어요.',
    noMatch: '이 조건에 맞는 매장이 없어요.',
    noMatchInCategory: (category: string) => `이 조건에 맞는 ${category} 매장이 없어요.`,
    unknownCategory: '없는 업종이에요.',
    details: (name: string) => `${name} 상세`,
    saveVenue: (name: string) => `${name} 세이브`,
    unsaveVenue: (name: string) => `${name} 세이브 취소`,

    /** 업종 이름 (홈 바로가기 · 필터 칩) */
    category: { CLUB: '클럽', LOUNGE_BAR: '라운지바', BAR: '칵테일바', SOLO_BAR: '혼술바' } as Record<VenueCategory, string>,

    detail: {
      tabs: { home: '홈', menu: '메뉴', photos: '사진', reviews: '리뷰' },
      back: '뒤로 가기',
      save: '세이브',
      unsave: '세이브 취소',
      share: '공유',
      showReviews: '리뷰 보기',
      tagShowReviews: (tag: string, count: number) => `${tag} ${count}명, 리뷰 보기`,
      copyAddress: '주소 복사',
      addressCopied: '주소를 복사했어요.',
      linkCopied: '링크를 복사했어요.',
      noMenu: '아직 등록된 메뉴가 없어요.',
      noIntro: '아직 등록된 소개가 없어요.',
      noPhotos: '아직 등록된 사진이 없어요.',
      reviewsError: '리뷰를 불러오지 못했어요.',
      intro: '매장 소개',
      introMore: '소개 더보기',
      introLess: '소개 접기',
      more: '더보기',
      less: '접기',
      mainMenu: '대표 메뉴',
      liked: '이런 점이 좋았어요',
      seeAll: '전체보기',
      seeAllOf: (title: string) => `${title} 전체보기`,
      openPhoto: (n: number) => `사진 ${n} 크게 보기`,
      photo: (n: number) => `사진 ${n}`,
      close: '닫기',
    },

    /** 매장 상세의 바로가기 버튼 */
    actions: {
      directions: '길찾기',
      call: '전화',
      tickets: '예매',
      booking: '예약',
      contact: '문의',
      save: '저장',
      saved: '저장됨',
      share: '공유',
    },

    /** 영업시간 · 가격 · 별점 문구 (format/venue.ts) */
    format: {
      state: { OPEN: '영업 중', BEFORE_OPEN: '영업 전', CLOSED: '영업 종료', DAY_OFF: '오늘 휴무' } as Record<OpenState, string>,
      /** 영업 중 뒤에 붙는 시각: "03:00 마감" */
      until: {
        CLOSE: (time: string) => `${time} 마감`,
        LAST_ORDER: (time: string) => `${time} 주문 마감`,
        LAST_ENTRY: (time: string) => `${time} 입장 마감`,
        OPEN: (time: string) => `${time} 오픈`,
      } as Record<OpenTimeType, (time: string) => string>,
      openWith: (note: string) => `영업 중 · ${note}`,
      opensAt: (time: string) => `${time} 오픈`,
      lastOrder: (time: string) => `${time} 주문 마감`,
      lastEntry: (time: string) => `${time} 입장 마감`,
      variablePrice: '변동 가격',
      free: '무료',
      won: (amount: number) => `${amount.toLocaleString('ko-KR')}원`,
      wonRange: (min: number, max: number) => `${min.toLocaleString('ko-KR')} ~ ${max.toLocaleString('ko-KR')}원`,
      wonFrom: (min: number) => `${min.toLocaleString('ko-KR')}원부터`,
      noPrice: '가격 미등록',
      /** 월요일부터 */
      dayNames: ['월요일', '화요일', '수요일', '목요일', '금요일', '토요일', '일요일'],
      dayShort: ['월', '화', '수', '목', '금', '토', '일'],
      range: (opens: string, closes: string) => `${opens} ~ ${closes}`,
      rangeNextDay: (opens: string, closes: string) => `${opens} ~ 다음날 ${closes}`,
      /** weekday는 0 = 일요일 */
      date: (month: number, day: number, weekday: number) => `${month}월 ${day}일 (${'일월화수목금토'[weekday]})`,
      reviews: (count: number) => `리뷰 ${count}`,
    },

    hours: {
      none: '영업시간 미등록',
      offToday: '오늘은 쉬어요',
      today: (ranges: string) => `오늘 ${ranges}`,
      expand: '영업시간 펼치기',
      collapse: '영업시간 접기',
      dayOff: '휴무',
      tempClosed: '임시 휴무',
    },

    reviews: {
      write: '리뷰 쓰기',
      editMine: '내 리뷰 고치기',
      empty: '아직 리뷰가 없어요. 첫 리뷰를 남겨 주세요.',
      ratingPending: '리뷰 5개부터 별점을 보여 드려요',
      liked: '이런 점이 좋았어요',
    },

    filter: {
      nearby: '가까운 순',
      locating: '위치 찾는 중',
      openNow: '영업 중',
      neighborhood: '동네',
      category: '업종',
      budget: '예산',
      budgetSheet: '예산 (가장 싼 메뉴 기준)',
      all: '전체',
      budgetUpTo: (won: number) => `${won / 10_000}만 원 이하`,
    },

    location: {
      denied: '위치 권한을 허용하면 가까운 순으로 볼 수 있어요.',
      error: '지금 위치를 가져오지 못했어요.',
    },

    map: {
      list: '목록',
      showList: '목록으로 보기',
      noKey: '지도 키(EXPO_PUBLIC_NAVER_MAP_CLIENT_ID)를 설정하면 지도가 보여요.',
      authFailed: '지도를 불러오지 못했어요. 지도 키와 등록한 주소를 확인해 주세요.',
      scriptError: '네이버 지도를 불러오지 못했어요.',
      myLocation: '내 위치로 이동',
      venueInfo: '매장 정보',
      backToList: '목록으로 돌아가기',
      loading: '매장을 불러오는 중이에요',
      count: (n: number) => `매장 ${n}곳`,
    },
  },
  en: {
    title: 'Place',
    notAvailable: "This place isn't available right now.",
    loadError: "Couldn't load place info.",
    noMatch: 'No places match these filters.',
    noMatchInCategory: (category: string) => `No ${category.toLowerCase()}s match these filters.`,
    unknownCategory: "This category doesn't exist.",
    details: (name: string) => `${name} details`,
    saveVenue: (name: string) => `Save ${name}`,
    unsaveVenue: (name: string) => `Unsave ${name}`,

    category: { CLUB: 'Club', LOUNGE_BAR: 'Lounge bar', BAR: 'Cocktail bar', SOLO_BAR: 'Solo bar' },

    detail: {
      tabs: { home: 'Home', menu: 'Menu', photos: 'Photos', reviews: 'Reviews' },
      back: 'Back',
      save: 'Save',
      unsave: 'Unsave',
      share: 'Share',
      showReviews: 'See reviews',
      tagShowReviews: (tag: string, count: number) => `${tag}, ${count} ${count === 1 ? 'person' : 'people'}, see reviews`,
      copyAddress: 'Copy address',
      addressCopied: 'Address copied.',
      linkCopied: 'Link copied.',
      noMenu: 'No menu yet.',
      noIntro: 'No description yet.',
      noPhotos: 'No photos yet.',
      reviewsError: "Couldn't load reviews.",
      intro: 'About',
      introMore: 'Read more about this place',
      introLess: 'Show less',
      more: 'More',
      less: 'Less',
      mainMenu: 'Highlights',
      liked: 'What people liked',
      seeAll: 'See all',
      seeAllOf: (title: string) => `See all: ${title}`,
      openPhoto: (n: number) => `View photo ${n}`,
      photo: (n: number) => `Photo ${n}`,
      close: 'Close',
    },

    actions: {
      directions: 'Directions',
      call: 'Call',
      tickets: 'Tickets',
      booking: 'Book',
      contact: 'Contact',
      save: 'Save',
      saved: 'Saved',
      share: 'Share',
    },

    format: {
      state: { OPEN: 'Open', BEFORE_OPEN: 'Not open yet', CLOSED: 'Closed', DAY_OFF: 'Closed today' },
      until: {
        CLOSE: (time: string) => `closes ${time}`,
        LAST_ORDER: (time: string) => `last order ${time}`,
        LAST_ENTRY: (time: string) => `last entry ${time}`,
        OPEN: (time: string) => `opens ${time}`,
      },
      openWith: (note: string) => `Open · ${note}`,
      opensAt: (time: string) => `Opens ${time}`,
      lastOrder: (time: string) => `Last order ${time}`,
      lastEntry: (time: string) => `Last entry ${time}`,
      variablePrice: 'Varies',
      free: 'Free',
      won: (amount: number) => `₩${amount.toLocaleString('en-US')}`,
      wonRange: (min: number, max: number) => `₩${min.toLocaleString('en-US')}–${max.toLocaleString('en-US')}`,
      wonFrom: (min: number) => `from ₩${min.toLocaleString('en-US')}`,
      noPrice: 'No prices yet',
      dayNames: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      dayShort: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      range: (opens: string, closes: string) => `${opens} – ${closes}`,
      rangeNextDay: (opens: string, closes: string) => `${opens} – ${closes} (next day)`,
      date: (month: number, day: number, weekday: number) =>
        `${EN_DAYS_FROM_SUNDAY[weekday]}, ${EN_MONTHS[month - 1]} ${day}`,
      reviews: reviewsEn,
    },

    hours: {
      none: 'Hours not listed',
      offToday: 'Closed today',
      today: (ranges: string) => `Today ${ranges}`,
      expand: 'Show opening hours',
      collapse: 'Hide opening hours',
      dayOff: 'Closed',
      tempClosed: 'Temporarily closed',
    },

    reviews: {
      write: 'Write a review',
      editMine: 'Edit my review',
      empty: 'No reviews yet. Be the first to leave one.',
      ratingPending: 'Ratings show after 5 reviews',
      liked: 'What people liked',
    },

    filter: {
      nearby: 'Nearby',
      locating: 'Locating…',
      openNow: 'Open now',
      neighborhood: 'Area',
      category: 'Category',
      budget: 'Budget',
      budgetSheet: 'Budget (cheapest item)',
      all: 'All',
      budgetUpTo: (won: number) => `Up to ₩${won.toLocaleString('en-US')}`,
    },

    location: {
      denied: 'Allow location access to sort by distance.',
      error: "Couldn't get your location right now.",
    },

    map: {
      list: 'List',
      showList: 'Show as list',
      noKey: 'Set the map key (EXPO_PUBLIC_NAVER_MAP_CLIENT_ID) to show the map.',
      authFailed: "Couldn't load the map. Check the map key and the registered URL.",
      scriptError: "Couldn't load Naver Map.",
      myLocation: 'Go to my location',
      venueInfo: 'Place info',
      backToList: 'Back to list',
      loading: 'Loading places…',
      count: (n: number) => `${n} ${n === 1 ? 'place' : 'places'}`,
    },
  },
});
