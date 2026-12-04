import Constants from 'expo-constants';
import { Platform } from 'react-native';

type OriginSource = {
  /** 운영처럼 서버 주소를 직접 정할 때 (EXPO_PUBLIC_API_URL) */
  configured?: string;
  platform: typeof Platform.OS;
  /** 웹: 지금 열린 페이지 주소 */
  pageOrigin?: string;
  /** 앱 개발 중: 폰이 접속한 개발 서버 주소 (예: 192.168.0.5:8081) */
  devServerHost?: string | null;
};

/**
 * API를 보낼 주소를 정한다.
 * 개발 중에는 개발 서버가 /api 요청을 백엔드로 넘기므로, 앱은 개발 서버 주소만 알면 된다.
 */
export function resolveApiOrigin({ configured, platform, pageOrigin, devServerHost }: OriginSource): string {
  if (configured) return configured.replace(/\/$/, '');
  if (platform === 'web' && pageOrigin) return pageOrigin;
  if (devServerHost) return `http://${devServerHost}`;
  throw new Error('서버 주소를 찾지 못했어요. EXPO_PUBLIC_API_URL을 설정해 주세요.');
}

let cached: string | undefined;

/** 처음 요청할 때 한 번 정하고 계속 쓴다. */
export function getApiOrigin(): string {
  cached ??= resolveApiOrigin({
    configured: process.env.EXPO_PUBLIC_API_URL,
    platform: Platform.OS,
    pageOrigin: Platform.OS === 'web' ? globalThis.location?.origin : undefined,
    devServerHost: Constants.expoConfig?.hostUri,
  });
  return cached;
}
