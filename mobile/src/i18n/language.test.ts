import { languageOf } from './language';

describe('languageOf', () => {
  it('휴대폰이 영어면 영어', () => {
    expect(languageOf('en-US')).toBe('en');
    expect(languageOf('en')).toBe('en');
  });

  it('그 외에는 한국어', () => {
    expect(languageOf('ko-KR')).toBe('ko');
    expect(languageOf('ja-JP')).toBe('ko');
    expect(languageOf(undefined)).toBe('ko');
  });
});
