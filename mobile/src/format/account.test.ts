import { account } from '@/i18n/account';

import { isValidNickname, joinedText, loginMethods } from './account';

const ko = account.ko;
const en = account.en;

describe('loginMethods', () => {
  it('연결한 소셜 다음에 이메일을 붙인다', () => {
    expect(loginMethods({ providers: ['KAKAO', 'NAVER'], hasPassword: true }, ko)).toBe('카카오 · 네이버 · 이메일');
  });

  it('소셜만 있으면 소셜만', () => {
    expect(loginMethods({ providers: ['GOOGLE'], hasPassword: false }, ko)).toBe('Google');
  });

  it('영어', () => {
    expect(loginMethods({ providers: ['KAKAO'], hasPassword: true }, en)).toBe('Kakao · Email');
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

describe('joinedText', () => {
  it('가입한 달을 한국어로', () => {
    expect(joinedText('2026-12', ko)).toBe('2026년 12월 가입');
    expect(joinedText('2027-03', ko)).toBe('2027년 3월 가입');
  });

  it('영어는 달 이름으로', () => {
    expect(joinedText('2026-12', en)).toBe('Joined Dec 2026');
    expect(joinedText('2027-03', en)).toBe('Joined Mar 2027');
  });
});
