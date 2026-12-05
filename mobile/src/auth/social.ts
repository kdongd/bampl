import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

import { startSocial } from '@/api/auth';

import type { SocialProvider } from './types';

export type SocialResult = { ticket: string } | { error: 'cancelled' | 'failed' };

/** login: 로그인 창에서 로그인 · 가입, link: 프로필 관리에서 지금 계정에 연결 */
export type SocialPurpose = 'login' | 'link';

/** 웹에서 제공자 화면으로 넘어갔다 돌아올 때까지 기억할 것 (탭을 닫으면 사라진다) */
type Pending = { provider: SocialProvider; next?: string; purpose?: SocialPurpose };
type Returned = Pending & { result: SocialResult };

const PENDING_KEY = 'bampl.socialPending';
const RETURNED_KEY = 'bampl.socialReturned';

/**
 * 서버가 돌려보낸 앱 주소에서 결과를 읽는다.
 * 성공: …/auth#ticket=일회용코드, 취소 · 실패: …/auth#error=cancelled
 */
export function readAuthReturn(url: string): SocialResult {
  const hash = url.includes('#') ? url.slice(url.indexOf('#') + 1) : '';
  const params = new URLSearchParams(hash);
  const ticket = params.get('ticket');
  if (ticket) return { ticket };
  return { error: params.get('error') === 'cancelled' ? 'cancelled' : 'failed' };
}

/**
 * 소셜 로그인: 서버에서 제공자 로그인 주소를 받아 연다.
 * 앱: 앱 안 브라우저로 열고, 로그인을 마치고 앱 주소로 돌아오면 일회용 코드를 꺼낸다.
 * 웹: 팝업은 폰 브라우저가 막으므로 페이지째 넘어간다. 돌아오면 /auth 화면이 이어서 처리한다 (끝나지 않는 Promise).
 */
export async function runSocialLogin(
  provider: SocialProvider,
  next?: string,
  purpose: SocialPurpose = 'login',
): Promise<SocialResult> {
  const returnUrl = Linking.createURL('auth');
  const { url } = await startSocial(provider, returnUrl);
  if (Platform.OS === 'web') {
    globalThis.sessionStorage?.setItem(PENDING_KEY, JSON.stringify({ provider, next, purpose } satisfies Pending));
    globalThis.location.assign(url);
    return new Promise(() => undefined);
  }
  const result = await WebBrowser.openAuthSessionAsync(url, returnUrl);
  if (result.type !== 'success') return { error: 'cancelled' };
  return readAuthReturn(result.url);
}

/**
 * 웹: 제공자에서 돌아온 주소(/auth#…)의 결과를 시작한 화면(로그인 창 · 프로필 관리)에 넘긴다.
 * 어느 쪽에서 시작했는지 돌려주고, 이 탭에서 시작한 것이 아니면 null
 */
export function keepWebReturn(url: string): SocialPurpose | null {
  const text = globalThis.sessionStorage?.getItem(PENDING_KEY);
  if (!text) return null;
  globalThis.sessionStorage.removeItem(PENDING_KEY);
  const returned: Returned = { ...(JSON.parse(text) as Pending), result: readAuthReturn(url) };
  globalThis.sessionStorage.setItem(RETURNED_KEY, JSON.stringify(returned));
  return returned.purpose ?? 'login';
}

/** 웹에서 제공자를 거쳐 돌아온 결과가 이 화면(purpose) 것이면 한 번 꺼낸다 */
export function takeWebReturn(purpose: SocialPurpose = 'login'): Returned | null {
  if (Platform.OS !== 'web') return null;
  const text = globalThis.sessionStorage?.getItem(RETURNED_KEY);
  if (!text) return null;
  const returned = JSON.parse(text) as Returned;
  if ((returned.purpose ?? 'login') !== purpose) return null;
  globalThis.sessionStorage.removeItem(RETURNED_KEY);
  return returned;
}
