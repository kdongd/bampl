/** 서버가 준 토큰 두 개: 접근(30분) · 로그인 유지(14일) */
export type Tokens = { accessToken: string; refreshToken: string };

export type SocialProvider = 'naver' | 'kakao' | 'google';

/** 마지막에 쓴 로그인 수단 — 로그인 화면에 "최근 로그인"으로 표시 */
export type LoginMethod = SocialProvider | 'email';
