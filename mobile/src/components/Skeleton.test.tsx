import { render, screen } from '@testing-library/react-native';

import { LoadingView } from './StateView';
import { BannerSkeleton, GridSkeleton, ProfileSkeleton, RowsSkeleton } from './Skeleton';

describe('불러오는 동안의 뼈대', () => {
  it('기본 로딩은 도는 동그라미 대신 뼈대를 그리고, 화면 낭독기에는 "불러오는 중"으로 읽힌다', async () => {
    await render(<LoadingView />);
    expect(screen.getByLabelText('불러오는 중')).toBeOnTheScreen();
    expect(screen.getByRole('progressbar')).toBeOnTheScreen();
  });

  it.each([
    ['매장 목록', <RowsSkeleton key="rows" />],
    ['순위 목록', <RowsSkeleton key="rank" count={3} thumb={64} rank padded />],
    ['2열 카드', <GridSkeleton key="grid" cardWidth={160} />],
    ['큰 카드', <BannerSkeleton key="banner" />],
    ['프로필', <ProfileSkeleton key="profile" />],
  ])('%s 뼈대도 하나의 "불러오는 중"으로 읽힌다', async (_, element) => {
    await render(element);
    expect(screen.getAllByLabelText('불러오는 중')).toHaveLength(1);
  });
});
