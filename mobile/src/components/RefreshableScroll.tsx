import { useRef, type ComponentProps } from 'react';
import {
  ActivityIndicator,
  Platform,
  RefreshControl,
  ScrollView,
  type GestureResponderEvent,
} from 'react-native';

import { useText } from '@/i18n';
import { colors } from '@/theme';

type Props = ComponentProps<typeof ScrollView> & {
  refreshing: boolean;
  onRefresh: () => void;
};

/** 위에서 이만큼 끌어내리면 새로고침 (웹) */
const PULL_DISTANCE = 72;

/**
 * 당겨서 새로고침이 되는 스크롤.
 * 앱은 기본 새로고침을 쓰고, 웹(아이폰 홈 화면 웹)은 기본 기능이 없어 손가락 움직임을 직접 본다.
 */
export function RefreshableScroll({ refreshing, onRefresh, children, style, ...props }: Props) {
  const t = useText().common;
  const start = useRef<{ x: number; y: number } | null>(null);

  if (Platform.OS !== 'web') {
    return (
      <ScrollView
        {...props}
        style={style}
        alwaysBounceVertical
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.icon} colors={[colors.icon]} />
        }>
        {children}
      </ScrollView>
    );
  }

  const scrollTop = (event: GestureResponderEvent) =>
    (event.currentTarget as unknown as { scrollTop: number }).scrollTop;

  const begin = (event: GestureResponderEvent) => {
    const touches = event.nativeEvent.touches;
    start.current = scrollTop(event) <= 0 && touches.length === 1 ? { x: touches[0].pageX, y: touches[0].pageY } : null;
  };

  const end = (event: GestureResponderEvent) => {
    const first = start.current;
    start.current = null;
    if (!first || refreshing || scrollTop(event) > 0) return;
    const last = event.nativeEvent.changedTouches[0];
    const down = last.pageY - first.y;
    const sideways = Math.abs(last.pageX - first.x);
    if (down >= PULL_DISTANCE && down > sideways * 1.5) onRefresh();
  };

  return (
    <ScrollView
      {...props}
      style={[style, { overscrollBehaviorY: 'contain' } as object]}
      onTouchStart={begin}
      onTouchEnd={end}
      onTouchCancel={() => {
        start.current = null;
      }}>
      {refreshing && <ActivityIndicator accessibilityLabel={t.refreshing} color={colors.icon} />}
      {children}
    </ScrollView>
  );
}
