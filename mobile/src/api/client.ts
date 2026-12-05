import { getTokens, setTokens } from '@/auth/session';
import type { Tokens } from '@/auth/types';
import { getLanguage, text } from '@/i18n';

import { getApiOrigin } from './origin';

/** 서버의 에러 응답 모양 — 백엔드 ErrorResponse와 같다. */
export type FieldError = { field: string; reason: string };
export type ErrorBody = { code: string; message: string; errors: FieldError[] };

/** 서버가 실패로 답했거나, 서버까지 닿지 못했을 때 화면이 받는 에러 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly errors: FieldError[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
  }

  /** 서버까지 닿지 못함 (와이파이 · 서버 꺼짐 · 시간 초과) */
  get isNetwork() {
    return this.status === 0;
  }
}

const TIMEOUT_MS = 10_000;
const networkError = () => new ApiError(0, 'NETWORK', text().common.networkError);

type Query = Record<string, string | number | boolean | null | undefined>;

export function toQueryString(query: Query = {}): string {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== null && value !== undefined && value !== '') params.append(key, String(value));
  });
  const text = params.toString();
  return text ? `?${text}` : '';
}

async function readError(response: Response): Promise<ApiError> {
  try {
    const body = (await response.json()) as Partial<ErrorBody>;
    if (body.code && body.message) {
      return new ApiError(response.status, body.code, body.message, body.errors ?? []);
    }
  } catch {
    // 본문이 JSON이 아니면 아래 기본 에러로
  }
  return new ApiError(response.status, 'UNKNOWN', text().common.unknownError);
}

type Options = RequestInit & {
  query?: Query;
  /** 로그인 토큰을 붙인다. 접근 토큰이 만료됐으면 한 번 다시 받고 이어서 보낸다. */
  auth?: boolean;
};

async function send(path: string, { query, headers, auth, ...init }: Options, accessToken?: string) {
  try {
    return await fetch(getApiOrigin() + path + toQueryString(query), {
      ...init,
      headers: {
        Accept: 'application/json',
        // 서버도 고정 글자(업종 · 태그 · 에러 메시지)를 이 언어로 보낸다
        'Accept-Language': getLanguage(),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...headers,
      },
      signal: init.signal ?? AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw networkError();
  }
}

let refreshing: Promise<Tokens | null> | null = null;

/**
 * 로그인 유지 토큰으로 새 토큰을 받는다.
 * 여러 요청이 동시에 만료돼도 서버에는 한 번만 묻고, 모두 같은 결과를 기다린다.
 * 유지 토큰도 만료 · 폐기됐으면 로그아웃 상태로 바꾼다.
 */
export function refreshTokens(): Promise<Tokens | null> {
  refreshing ??= (async () => {
    const current = getTokens();
    if (!current) return null;
    const response = await send('/api/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: current.refreshToken }),
    });
    if (response.status === 401) {
      await setTokens(null);
      return null;
    }
    if (!response.ok) throw await readError(response);
    const next = (await response.json()) as Tokens;
    await setTokens(next);
    return next;
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

/**
 * 모든 API 요청이 지나는 한 곳. 화면은 fetch를 직접 쓰지 않는다.
 * 실패는 항상 ApiError로 바꿔서 던진다.
 */
export async function request<T>(path: string, options: Options = {}): Promise<T> {
  const used = options.auth ? getTokens()?.accessToken : undefined;
  let response = await send(path, options, used);

  if (response.status === 401 && used) {
    // 그사이 다른 요청이 이미 새로 받았으면 그 토큰으로, 아니면 직접 한 번 받는다
    const latest = getTokens();
    const next = latest && latest.accessToken !== used ? latest : await refreshTokens();
    if (next) response = await send(path, options, next.accessToken);
  }

  if (!response.ok) throw await readError(response);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}
