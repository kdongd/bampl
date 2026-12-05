import { addRecent, MAX_RECENT, parseRecent } from './recent';

describe('최근 검색어', () => {
  it('새 말을 맨 앞에 넣고 같은 말은 앞으로 올린다', () => {
    expect(addRecent(['홍대', '클럽'], '클럽')).toEqual(['클럽', '홍대']);
    expect(addRecent(['홍대'], '  성수 ')).toEqual(['성수', '홍대']);
  });

  it('빈 말은 넣지 않고 개수를 넘으면 오래된 것을 뺀다', () => {
    expect(addRecent(['홍대'], '   ')).toEqual(['홍대']);
    const many = Array.from({ length: MAX_RECENT }, (_, i) => `말${i}`);
    expect(addRecent(many, '새 말')).toHaveLength(MAX_RECENT);
    expect(addRecent(many, '새 말')[0]).toBe('새 말');
  });

  it('저장된 글이 이상하면 빈 목록', () => {
    expect(parseRecent(null)).toEqual([]);
    expect(parseRecent('{')).toEqual([]);
    expect(parseRecent('["홍대", 3]')).toEqual(['홍대']);
  });
});
