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
const NETWORK_ERROR = new ApiError(0, 'NETWORK', '연결을 확인하고 다시 시도해 주세요.');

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
  return new ApiError(response.status, 'UNKNOWN', '잠시 후 다시 시도해 주세요.');
}

/**
 * 모든 API 요청이 지나는 한 곳. 화면은 fetch를 직접 쓰지 않는다.
 * 실패는 항상 ApiError로 바꿔서 던진다.
 */
export async function request<T>(path: string, options: RequestInit & { query?: Query } = {}): Promise<T> {
  const { query, headers, ...init } = options;
  let response: Response;
  try {
    response = await fetch(getApiOrigin() + path + toQueryString(query), {
      ...init,
      headers: { Accept: 'application/json', ...headers },
      signal: init.signal ?? AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw NETWORK_ERROR;
  }
  if (!response.ok) throw await readError(response);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}
