import type { SocialProvider } from '@/auth/types';

import { request } from './client';

/** 내 정보 — 백엔드 MeResponse와 같다 */
export type Me = {
  id: number;
  /** 소셜로만 가입했고 제공자가 확인한 이메일이 없으면 null */
  email: string | null;
  /** 닉네임 (정하지 않았으면 null) */
  nickname: string | null;
  providers: ('GOOGLE' | 'KAKAO' | 'NAVER')[];
  hasPassword: boolean;
  role: 'USER' | 'ADMIN';
};

export type LoginResponse = { accessToken: string; refreshToken: string; user: Me };

export type EmailCodePurpose = 'SIGNUP' | 'PASSWORD_RESET';

const json = (body: unknown): RequestInit => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export const sendEmailCode = (email: string, purpose: EmailCodePurpose) =>
  request<void>('/api/auth/email-codes', json({ email, purpose }));

export const signup = (email: string, password: string, code: string) =>
  request<LoginResponse>('/api/auth/signup', json({ email, password, code }));

export const login = (email: string, password: string) =>
  request<LoginResponse>('/api/auth/login', json({ email, password }));

export const resetPassword = (email: string, code: string, newPassword: string) =>
  request<void>('/api/auth/password/reset', json({ email, code, newPassword }));

export const startSocial = (provider: SocialProvider, returnUrl: string) =>
  request<{ url: string }>(`/api/auth/social/${provider}/start`, json({ returnUrl }));

export const exchangeSocial = (ticket: string) => request<LoginResponse>('/api/auth/social/exchange', json({ ticket }));

export const linkSocial = (ticket: string, password: string) =>
  request<LoginResponse>('/api/auth/social/link', json({ ticket, password }));

export const logout = (refreshToken: string) =>
  request<void>('/api/auth/logout', { ...json({ refreshToken }), auth: true });

export const fetchMe = () => request<Me>('/api/me', { auth: true });

/** 닉네임 바꾸기: 2~12자 한글 · 영문 · 숫자 · 밑줄 */
export const updateNickname = (nickname: string) =>
  request<Me>('/api/me', { ...json({ nickname }), method: 'PATCH', auth: true });

export const withdraw = () => request<void>('/api/me', { method: 'DELETE', auth: true });
