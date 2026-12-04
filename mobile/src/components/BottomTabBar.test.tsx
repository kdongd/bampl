import { fireEvent, render, screen } from '@testing-library/react-native';
import type { BottomTabBarProps } from 'expo-router/tabs';

import { BottomTabBar } from './BottomTabBar';

const ROUTES = ['index', 'map', 'events', 'saved', 'my', 'notifications'].map((name) => ({ key: `${name}-key`, name }));

async function renderBar(index = 0) {
  const navigateToTab = jest.fn();
  const emit = jest.fn(() => ({ defaultPrevented: false }));
  const props = {
    state: { index, routes: ROUTES },
    descriptors: {},
    emitter: { emit },
    navigateToTab,
    insets: { top: 0, bottom: 0, left: 0, right: 0 },
  } as unknown as BottomTabBarProps;

  await render(<BottomTabBar {...props} />);
  return { navigateToTab };
}

describe('BottomTabBar', () => {
  it('탭 5개를 순서대로 그린다', async () => {
    await renderBar();

    expect(screen.getAllByRole('tab').map((tab) => tab.props.accessibilityLabel)).toEqual([
      'HOME',
      'MAP',
      'EVENTS',
      'SAVED',
      'MY',
    ]);
  });

  it('지금 탭은 선택된 상태로 표시한다', async () => {
    await renderBar(3);

    expect(screen.getByRole('tab', { name: 'SAVED' })).toBeSelected();
    expect(screen.getByRole('tab', { name: 'HOME' })).not.toBeSelected();
  });

  it('탭에 없는 화면(알림)에서는 HOME을 고른 탭으로 보여 준다', async () => {
    await renderBar(5);

    expect(screen.getAllByRole('tab')).toHaveLength(5);
    expect(screen.getByRole('tab', { name: 'HOME' })).toBeSelected();
  });

  it('다른 탭을 누르면 그 탭으로 이동한다', async () => {
    const { navigateToTab } = await renderBar(0);

    await fireEvent.press(screen.getByRole('tab', { name: 'EVENTS' }));

    expect(navigateToTab).toHaveBeenCalledWith('events-key');
  });

  it('지금 탭을 다시 누르면 이동하지 않는다', async () => {
    const { navigateToTab } = await renderBar(0);

    await fireEvent.press(screen.getByRole('tab', { name: 'HOME' }));

    expect(navigateToTab).not.toHaveBeenCalled();
  });
});
