import { isValidNickname, loginMethods } from './account';

describe('loginMethods', () => {
  it('연결한 소셜 다음에 이메일을 붙인다', () => {
    expect(loginMethods({ providers: ['KAKAO', 'NAVER'], hasPassword: true })).toBe('카카오 · 네이버 · 이메일');
  });

  it('소셜만 있으면 소셜만', () => {
    expect(loginMethods({ providers: ['GOOGLE'], hasPassword: false })).toBe('Google');
  });
});

describe('isValidNickname', () => {
  it.each(['밤플', 'night_owl', '홍대12', '  밤플러  '])('%s는 쓸 수 있다', (nickname) => {
    expect(isValidNickname(nickname)).toBe(true);
  });

  it.each(['밤', 'a', '열세글자를넘는닉네임입니다', '밤 플', '밤플!', 'ㅋㅋㅋ', ''])('%s는 쓸 수 없다', (nickname) => {
    expect(isValidNickname(nickname)).toBe(false);
  });
});
