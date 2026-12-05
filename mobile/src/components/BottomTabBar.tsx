import Ionicons from '@expo/vector-icons/Ionicons';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { colors } from '@/theme';

import { Touchable } from './Touchable';

type IconName = 'home' | 'location' | 'ticket' | 'bookmark' | 'person';

/** 탭 화면 파일 이름 → 아래 탭에 보일 글자 · 아이콘 */
export const BOTTOM_TABS: Record<string, { label: string; icon: IconName }> = {
  index: { label: 'HOME', icon: 'home' },
  map: { label: 'MAP', icon: 'location' },
  events: { label: 'EVENTS', icon: 'ticket' },
  saved: { label: 'SAVED', icon: 'bookmark' },
  my: { label: 'MY', icon: 'person' },
};

/** 막대 안쪽 여백 · 테두리 */
const PAD = 4;
const BORDER = 1;
/** 꾹 누르고 있으면 물방울이 떠오르기까지 (ms) */
const HOLD_MS = 220;
/** 고른 탭 바탕이 옆 탭으로 미끄러질 때: 살짝 지나쳤다가 돌아오는 정도 */
const SLIDE = { damping: 17, stiffness: 210, mass: 0.9 };
/** 물방울이 부풀고 가라앉을 때 */
const LIFT = { damping: 14, stiffness: 260 };

/**
 * 화면 아래에 떠 있는 둥근 탭 막대. 고른 탭은 채운 아이콘 + 옅은 바탕.
 * - 다른 탭을 누르면 바탕이 그 탭으로 미끄러져 가며 잠깐 옆으로 늘어난다.
 * - 꾹 누르면 바탕이 물방울처럼 부풀어 손가락을 따라오고, 손을 떼면 그 자리 탭으로 간다.
 * 알림처럼 탭에 없는 화면에서는 HOME을 고른 탭으로 보여 준다.
 */
export function BottomTabBar({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const current = state.routes[state.index]?.name;
  const activeName = current && BOTTOM_TABS[current] ? current : 'index';
  const tabs = state.routes.filter((route) => BOTTOM_TABS[route.name]);
  const activeIndex = Math.max(
    0,
    tabs.findIndex((route) => route.name === activeName),
  );

  const [barWidth, setBarWidth] = useState(0);
  const tabWidth = barWidth ? (barWidth - (PAD + BORDER) * 2) / tabs.length : 0;
  /** 꾹 눌러 옮기다 놓을 때마다 1씩: 탭이 안 바뀌어도(로그인 창) 바탕을 제자리로 돌린다 */
  const [dropCount, setDropCount] = useState(0);

  const x = useSharedValue(0);
  const stretch = useSharedValue(1);
  const lifted = useSharedValue(0);
  /** 처음 자리를 잡았는지 */
  const placed = useSharedValue(false);

  useEffect(() => {
    if (!tabWidth) return;
    const target = activeIndex * tabWidth;
    if (!placed.get()) {
      // 처음 그릴 때는 움직이지 않고 그 자리에 둔다
      x.set(target);
      placed.set(true);
      return;
    }
    x.set(withSpring(target, SLIDE));
    stretch.set(withSequence(withTiming(1.14, { duration: 110 }), withSpring(1, SLIDE)));
  }, [activeIndex, tabWidth, dropCount, placed, x, stretch]);

  const open = (route: (typeof tabs)[number]) => {
    const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (route.name !== activeName && !event.defaultPrevented) navigateToTab(route.key);
  };

  const drop = (i: number) => {
    setDropCount((n) => n + 1);
    const route = tabs[i];
    if (route) open(route);
  };

  const last = tabs.length - 1;
  const drag = usePanGesture({
    activateAfterLongPress: HOLD_MS,
    onActivate: (e) => {
      'worklet';
      lifted.set(withSpring(1, LIFT));
      x.set(withSpring(Math.min(Math.max(e.x - PAD - BORDER - tabWidth / 2, 0), last * tabWidth), LIFT));
    },
    onUpdate: (e) => {
      'worklet';
      x.set(Math.min(Math.max(e.x - PAD - BORDER - tabWidth / 2, 0), last * tabWidth));
    },
    onDeactivate: () => {
      'worklet';
      lifted.set(withSpring(0, LIFT));
      const i = tabWidth ? Math.round(x.get() / tabWidth) : 0;
      x.set(withSpring(i * tabWidth, SLIDE));
      scheduleOnRN(drop, i);
    },
  });

  const pillStyle = useAnimatedStyle(() => ({
    opacity: tabWidth ? 1 : 0,
    transform: [
      { translateX: x.get() },
      { scaleX: stretch.get() * interpolate(lifted.get(), [0, 1], [1, 1.22]) },
      { scaleY: interpolate(lifted.get(), [0, 1], [1, 1.3]) },
    ],
    backgroundColor: lifted.get() > 0.05 ? colors.tabDroplet : colors.tabActiveBackground,
    borderColor: lifted.get() > 0.05 ? colors.tabDropletEdge : 'transparent',
    shadowOpacity: interpolate(lifted.get(), [0, 1], [0, 0.18]),
  }));

  return (
    <GestureDetector gesture={drag}>
      <View
        accessibilityRole="tablist"
        onLayout={(e: LayoutChangeEvent) => setBarWidth(e.nativeEvent.layout.width)}
        style={[styles.bar, { marginBottom: Math.max(insets.bottom, 3) }]}>
        {/* 고른 탭 바탕 (꾹 누르면 물방울). 아이콘 아래에 깔린다 */}
        <Animated.View pointerEvents="none" style={[styles.pill, { width: tabWidth }, pillStyle]} />
        {tabs.map((route) => {
          const tab = BOTTOM_TABS[route.name];
          const active = route.name === activeName;
          return (
            <Touchable
              key={route.key}
              role="tab"
              label={tab.label}
              selected={active}
              onPress={() => open(route)}
              style={styles.tab}>
              <Ionicons name={active ? tab.icon : `${tab.icon}-outline`} size={30} color={colors.tabIcon} />
              <Text style={[styles.label, active && styles.activeLabel]}>{tab.label}</Text>
            </Touchable>
          );
        })}
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    marginHorizontal: 12,
    marginTop: 3,
    padding: PAD,
    borderRadius: 32,
    borderWidth: BORDER,
    borderColor: colors.line,
    backgroundColor: colors.background,
    shadowColor: '#111111',
    shadowOpacity: 0.07,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  pill: {
    position: 'absolute',
    top: PAD,
    left: PAD,
    height: 54,
    borderRadius: 27,
    borderWidth: 1,
    shadowColor: '#111111',
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  tab: {
    flex: 1,
    minWidth: 0,
    minHeight: 54,
    gap: 2,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: 10, fontWeight: '400', letterSpacing: 0.2, color: colors.tabLabel },
  activeLabel: { fontWeight: '500', color: colors.tabLabelActive },
});
