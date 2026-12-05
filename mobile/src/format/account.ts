import type { Me } from '@/api/auth';

const PROVIDER_NAMES: Record<Me['providers'][number], string> = { NAVER: '네이버', KAKAO: '카카오', GOOGLE: 'Google' };

/** 로그인 수단 한 줄 (예: 카카오 · 이메일) */
export function loginMethods(me: Pick<Me, 'providers' | 'hasPassword'>): string {
  const names = me.providers.map((provider) => PROVIDER_NAMES[provider]);
  if (me.hasPassword) names.push('이메일');
  return names.join(' · ');
}
