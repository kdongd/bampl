import { getTokens, setTokens } from '@/auth/session';

import { ApiError, request, toQueryString } from './client';

jest.mock('./origin', () => ({ getApiOrigin: () => 'http://test.local' }));
jest.mock('@/auth/storage', () => ({ loadTokens: async () => null, saveTokens: async () => undefined }));

const fetchMock = jest.fn();
globalThis.fetch = fetchMock;

function respond(status: number, body: unknown) {
  fetchMock.mockResolvedValueOnce(
    new Response(typeof body === 'string' ? body : JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
}

async function captureError(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise;
  } catch (error) {
    return error as ApiError;
  }
  throw new Error('에러가 나야 하는데 성공했어요');
}

afterEach(() => fetchMock.mockReset());

describe('toQueryString', () => {
  it('값이 없는 조건은 빼고 붙인다', () => {
    expect(toQueryString({ category: 'CLUB', keyword: '', cursor: undefined, size: 10 })).toBe('?category=CLUB&size=10');
  });

  it('조건이 하나도 없으면 빈 문자열', () => {
    expect(toQueryString({})).toBe('');
  });
});

describe('request', () => {
  it('성공하면 본문을 돌려준다', async () => {
    respond(200, { venues: [], nextCursor: null });

    await expect(request('/api/venues', { query: { size: 10 } })).resolves.toEqual({ venues: [], nextCursor: null });
    expect(fetchMock).toHaveBeenCalledWith('http://test.local/api/venues?size=10', expect.any(Object));
  });

  it('서버 에러 응답은 같은 모양의 ApiError로 바꾼다', async () => {
    respond(400, {
      code: 'INVALID_INPUT',
      message: '요청 값이 올바르지 않습니다.',
      errors: [{ field: 'size', reason: '100 이하여야 합니다' }],
    });

    const error = await captureError(request('/api/venues'));

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(400);
    expect(error.code).toBe('INVALID_INPUT');
    expect(error.errors).toEqual([{ field: 'size', reason: '100 이하여야 합니다' }]);
  });

  it('본문이 JSON이 아니어도 ApiError로 바꾼다', async () => {
    respond(502, 'Bad Gateway');

    const error = await captureError(request('/api/venues'));

    expect(error.status).toBe(502);
    expect(error.code).toBe('UNKNOWN');
  });

  it('서버까지 닿지 못하면 연결 에러', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Network request failed'));

    const error = await captureError(request('/api/venues'));

    expect(error.isNetwork).toBe(true);
    expect(error.message).toBe('연결을 확인하고 다시 시도해 주세요.');
  });
});

describe('로그인 토큰', () => {
  const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  const authOf = (init: RequestInit) => (init.headers as Record<string, string>).Authorization;

  beforeEach(() => setTokens({ accessToken: 'old-access', refreshToken: 'old-refresh' }));
  afterEach(() => setTokens(null));

  it('auth 요청에 접근 토큰을 붙인다', async () => {
    respond(200, { id: 1 });

    await request('/api/me', { auth: true });

    expect(authOf(fetchMock.mock.calls[0][1])).toBe('Bearer old-access');
  });

  it('여러 요청이 동시에 만료돼도 토큰은 한 번만 다시 받고, 원래 요청을 이어서 보낸다', async () => {
    fetchMock.mockImplementation(async (url: string, init: RequestInit) => {
      if (url.endsWith('/api/auth/refresh')) return json(200, { accessToken: 'new-access', refreshToken: 'new-refresh' });
      return authOf(init) === 'Bearer new-access' ? json(200, { ok: url }) : json(401, { code: 'UNAUTHORIZED', message: '로그인이 필요합니다.' });
    });

    const results = await Promise.all([request('/api/me', { auth: true }), request('/api/me/saves', { auth: true })]);

    expect(results).toEqual([{ ok: 'http://test.local/api/me' }, { ok: 'http://test.local/api/me/saves' }]);
    expect(fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/api/auth/refresh'))).toHaveLength(1);
    expect(getTokens()).toEqual({ accessToken: 'new-access', refreshToken: 'new-refresh' });
  });

  it('로그인 유지 토큰도 만료됐으면 로그아웃 상태가 된다', async () => {
    fetchMock.mockImplementation(async () => json(401, { code: 'UNAUTHORIZED', message: '로그인이 필요합니다.' }));

    const error = await captureError(request('/api/me', { auth: true }));

    expect(error.code).toBe('UNAUTHORIZED');
    expect(getTokens()).toBeNull();
  });
});
