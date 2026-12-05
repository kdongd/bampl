import type { VenueSummary } from '@/api/venues';

import { filterSaved, seoulDateText } from './saved';

const venue = (id: number, name: string, category: VenueSummary['category'], neighborhood: string) =>
  ({ id, name, category, neighborhood: { id, name: neighborhood } }) as VenueSummary;

const saved = [venue(1, '클럽 펄스', 'CLUB', '성수'), venue(2, '바 라임', 'BAR', '홍대'), venue(3, '라운지 블루', 'LOUNGE_BAR', '성수')];

describe('filterSaved', () => {
  it('기본은 받은 순서(최근 저장순) 그대로', () => {
    expect(filterSaved(saved, { category: null, keyword: '', sort: 'recent' }).map((v) => v.id)).toEqual([1, 2, 3]);
  });

  it('업종으로 거른다', () => {
    expect(filterSaved(saved, { category: 'BAR', keyword: '', sort: 'recent' }).map((v) => v.id)).toEqual([2]);
  });

  it('검색어는 매장 이름과 동네에 맞춘다', () => {
    expect(filterSaved(saved, { category: null, keyword: '성수', sort: 'recent' }).map((v) => v.id)).toEqual([1, 3]);
    expect(filterSaved(saved, { category: null, keyword: '라임', sort: 'recent' }).map((v) => v.id)).toEqual([2]);
  });

  it('이름순은 가나다순', () => {
    expect(filterSaved(saved, { category: null, keyword: '', sort: 'name' }).map((v) => v.name)).toEqual([
      '라운지 블루',
      '바 라임',
      '클럽 펄스',
    ]);
  });
});

describe('seoulDateText', () => {
  it('서울 날짜로 바꾼다 (자정 넘으면 다음 날)', () => {
    expect(seoulDateText('2026-12-03T05:00:00Z')).toBe('2026.12.03');
    expect(seoulDateText('2026-12-03T16:30:00Z')).toBe('2026.12.04');
  });
});
