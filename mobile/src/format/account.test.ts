import { loginMethods } from './account';

describe('loginMethods', () => {
  it('연결한 소셜 다음에 이메일을 붙인다', () => {
    expect(loginMethods({ providers: ['KAKAO', 'NAVER'], hasPassword: true })).toBe('카카오 · 네이버 · 이메일');
  });

  it('소셜만 있으면 소셜만', () => {
    expect(loginMethods({ providers: ['GOOGLE'], hasPassword: false })).toBe('Google');
  });
});
