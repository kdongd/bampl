import { defineText } from './define';

/** 여러 화면에서 같이 쓰는 글자 */
export const common = defineText({
  ko: {
    networkError: '연결을 확인하고 다시 시도해 주세요.',
    unknownError: '잠시 후 다시 시도해 주세요.',
    loading: '불러오는 중',
    refreshing: '새로고침 중',
    retry: '다시 불러오기',
    close: '닫기',
    back: '뒤로 가기',
    cancel: '취소',
    confirm: '확인',
  },
  en: {
    networkError: 'Check your connection and try again.',
    unknownError: 'Please try again in a moment.',
    loading: 'Loading',
    refreshing: 'Refreshing',
    retry: 'Try again',
    close: 'Close',
    back: 'Go back',
    cancel: 'Cancel',
    confirm: 'OK',
  },
});
