import { resolveApiOrigin } from './origin';

describe('resolveApiOrigin', () => {
  it('직접 정한 주소가 있으면 그 주소를 쓴다 (끝의 / 제거)', () => {
    expect(
      resolveApiOrigin({ configured: 'https://bampl.kr/', platform: 'android', devServerHost: '192.168.0.5:8081' }),
    ).toBe('https://bampl.kr');
  });

  it('웹은 지금 열린 페이지 주소로 보낸다', () => {
    expect(resolveApiOrigin({ platform: 'web', pageOrigin: 'http://localhost:8081' })).toBe('http://localhost:8081');
  });

  it('폰 앱은 접속한 개발 서버 주소로 보낸다', () => {
    expect(resolveApiOrigin({ platform: 'android', devServerHost: '192.168.0.5:8081' })).toBe(
      'http://192.168.0.5:8081',
    );
  });

  it('어느 주소도 없으면 이유를 알려 주며 멈춘다', () => {
    expect(() => resolveApiOrigin({ platform: 'android', devServerHost: null })).toThrow('EXPO_PUBLIC_API_URL');
  });
});
