import { request } from './client';

/** 공개 프로필 — 백엔드 PublicProfileResponse와 같다. 공유 링크로 누구나 본다 */
export type PublicProfile = {
  id: number;
  nickname: string | null;
  profileImageUrl: string | null;
  /** 가입한 달 (예: "2026-12") */
  joinedMonth: string;
  reviewCount: number;
  saveCount: number;
};

export const publicProfileKey = (userId: string) => ['users', 'profile', userId] as const;

export const getPublicProfile = (userId: string) => request<PublicProfile>(`/api/users/${userId}/profile`);
