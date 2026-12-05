import type { Me } from '@/api/auth';

/** 소셜 로그인 이름 */
export const PROVIDER_NAMES: Record<Me['providers'][number], string> = { NAVER: '네이버', KAKAO: '카카오', GOOGLE: 'Google' };

/** 로그인 수단 한 줄 (예: 카카오 · 이메일) */
export function loginMethods(me: Pick<Me, 'providers' | 'hasPassword'>): string {
  const names = me.providers.map((provider) => PROVIDER_NAMES[provider]);
  if (me.hasPassword) names.push('이메일');
  return names.join(' · ');
}

/** 닉네임 규칙 (서버와 같다): 앞뒤 공백을 빼고 2~12자, 한글 · 영문 · 숫자 · 밑줄 */
export const NICKNAME_RULE = '2~12자, 한글 · 영문 · 숫자 · 밑줄(_)만 쓸 수 있어요.';

export function isValidNickname(nickname: string): boolean {
  return /^[가-힣A-Za-z0-9_]{2,12}$/.test(nickname.trim());
}

/** 가입한 달 "2026-12" → "2026년 12월 가입" */
export function joinedText(joinedMonth: string): string {
  const [year, month] = joinedMonth.split('-');
  return `${year}년 ${Number(month)}월 가입`;
}
