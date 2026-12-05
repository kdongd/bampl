import { readAuthReturn } from './social';

jest.mock('@/api/auth', () => ({ startSocial: jest.fn() }));

describe('readAuthReturn', () => {
  it('성공하면 일회용 코드를 꺼낸다', () => {
    expect(readAuthReturn('exp://192.168.0.5:8081/--/auth#ticket=abc-123')).toEqual({ ticket: 'abc-123' });
  });

  it('취소', () => {
    expect(readAuthReturn('bampl://auth#error=cancelled')).toEqual({ error: 'cancelled' });
  });

  it('결과가 없으면 실패', () => {
    expect(readAuthReturn('bampl://auth')).toEqual({ error: 'failed' });
    expect(readAuthReturn('bampl://auth#error=failed')).toEqual({ error: 'failed' });
  });
});
