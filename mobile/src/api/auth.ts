import { File } from 'expo-file-system';
import { Platform } from 'react-native';

import type { SocialProvider } from '@/auth/types';

import { request } from './client';

/** 내 정보 — 백엔드 MeResponse와 같다 */
export type Me = {
  id: number;
  /** 소셜로만 가입했고 제공자가 확인한 이메일이 없으면 null */
  email: string | null;
  /** 닉네임 (정하지 않았으면 null) */
  nickname: string | null;
  /** 프로필 사진 주소 (올리지 않았으면 null) */
  profileImageUrl: string | null;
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

/** 로그인한 채로 소셜 계정 붙이기: 소셜 로그인을 거쳐 받은 일회용 코드를 넘긴다 */
export const connectSocial = (ticket: string) =>
  request<Me>('/api/me/social', { ...json({ ticket }), auth: true });

/** 소셜 연결 해제 (하나뿐인 로그인 방법이면 서버가 거절한다) */
export const disconnectSocial = (provider: SocialProvider) =>
  request<Me>(`/api/me/social/${provider}`, { method: 'DELETE', auth: true });

export const withdraw = () => request<void>('/api/me', { method: 'DELETE', auth: true });

/** 프로필 사진 올리기: 폰에 있는 JPEG 파일(uri)을 image 칸에 담아 보낸다 */
export async function uploadProfileImage(uri: string): Promise<Me> {
  const body = new FormData();
  if (Platform.OS === 'web') {
    body.append('image', await (await fetch(uri)).blob(), 'profile.jpg');
  } else {
    // 앱의 fetch는 { uri, name, type } 모양을 읽지 못해서, 파일 내용을 직접 읽는 File로 넘긴다
    body.append('image', new File(uri) as unknown as Blob, 'profile.jpg');
  }
  return request<Me>('/api/me/profile-image', { method: 'PUT', body, auth: true });
}

export const removeProfileImage = () => request<Me>('/api/me/profile-image', { method: 'DELETE', auth: true });
