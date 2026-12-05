import { pushRecent, type RecentVenue } from './recentVenues';

// 기기 저장소는 여기서 쓰지 않는다 (목록 순서 계산만 확인)
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: { getItem: jest.fn(), setItem: jest.fn(), removeItem: jest.fn() },
}));

const venue = (id: number): RecentVenue => ({
  id,
  name: `매장 ${id}`,
  categoryLabel: '칵테일바',
  neighborhood: { id: 1, name: '성수' },
  thumbnailUrl: null,
});

describe('pushRecent', () => {
  it('방금 본 매장이 맨 앞', () => {
    expect(pushRecent([venue(1), venue(2)], venue(3)).map((v) => v.id)).toEqual([3, 1, 2]);
  });

  it('다시 본 매장은 앞으로 옮기고 한 번만 남긴다', () => {
    expect(pushRecent([venue(1), venue(2), venue(3)], venue(2)).map((v) => v.id)).toEqual([2, 1, 3]);
  });

  it('최대 개수를 넘으면 오래된 것부터 뺀다', () => {
    expect(pushRecent([venue(1), venue(2)], venue(3), 2).map((v) => v.id)).toEqual([3, 1]);
  });
});
