import { ApiError, request, toQueryString } from './client';

jest.mock('./origin', () => ({ getApiOrigin: () => 'http://test.local' }));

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
