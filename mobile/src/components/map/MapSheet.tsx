import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { colors } from '@/theme';

/** 시트가 멈추는 높이: 조금(머리만) · 절반 · 거의 전체 */
export type SheetLevel = 'peek' | 'middle' | 'high';

const LEVELS: SheetLevel[] = ['peek', 'middle', 'high'];

/** 거의 전체로 올렸을 때 위에 남기는 지도 */
const HIGH_GAP = 24;

/** 끝까지 끌지 않아도 빠르게 튕기면 다음 단계로 가도록, 손을 뗀 속도를 거리로 바꿔 더한다 */
const FLING_SECONDS = 0.15;

type Props = {
  /** 시트가 올라갈 수 있는 전체 높이 (지도 칸 높이) */
  areaHeight: number;
  /** 가장 낮을 때 보이는 높이 */
  peekHeight: number;
  level: SheetLevel;
  onLevelChange: (level: SheetLevel) => void;
  /** 손잡이와 함께 끌 수 있는 머리 부분 */
  header: ReactNode;
  /** 시트 바로 위 오른쪽에 떠서 시트와 같이 움직이는 것 (내 위치 버튼) */
  floating?: ReactNode;
  children: ReactNode;
};

/** 단계마다 화면에 보이는 시트 높이 */
export function visibleHeight(level: SheetLevel, areaHeight: number, peekHeight: number): number {
  if (level === 'peek') return Math.min(peekHeight, areaHeight);
  if (level === 'middle') return Math.max(peekHeight, Math.round(areaHeight * 0.45));
  return Math.max(peekHeight, areaHeight - HIGH_GAP);
}

/**
 * 지도 위에 겹치는 아래 시트 (네이버 지도처럼).
 * 머리 부분을 위아래로 끌면 크기가 바뀌고, 손을 떼면 가장 가까운 단계에 멈춘다.
 */
export function MapSheet({ areaHeight, peekHeight, level, onLevelChange, header, floating, children }: Props) {
  const heights = LEVELS.map((item) => visibleHeight(item, areaHeight, peekHeight));
  const visible = useSharedValue(visibleHeight(level, areaHeight, peekHeight));
  const startVisible = useSharedValue(0);

  // 단계가 바뀌면(핀을 골랐을 때 등) 그 높이로 부드럽게 옮긴다
  const target = heights[LEVELS.indexOf(level)];
  useEffect(() => {
    visible.set(withTiming(target, { duration: 220, easing: Easing.out(Easing.cubic) }));
  }, [target, visible]);

  const pan = usePanGesture({
    activeOffsetY: [-6, 6],
    onBegin: () => {
      'worklet';
      startVisible.set(visible.get());
    },
    onUpdate: (event) => {
      'worklet';
      const next = startVisible.get() - event.translationY;
      visible.set(Math.min(Math.max(next, heights[0]), heights[2]));
    },
    onDeactivate: (event) => {
      'worklet';
      const projected = visible.get() - event.velocityY * FLING_SECONDS;
      let nearest = 0;
      for (let i = 1; i < heights.length; i++) {
        if (Math.abs(heights[i] - projected) < Math.abs(heights[nearest] - projected)) nearest = i;
      }
      visible.set(withTiming(heights[nearest], { duration: 220, easing: Easing.out(Easing.cubic) }));
      scheduleOnRN(onLevelChange, LEVELS[nearest]);
    },
  });

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: areaHeight - visible.get() }] }));

  return (
    <Animated.View style={[styles.sheet, { height: areaHeight }, sheetStyle]}>
      {floating && level !== 'high' && <View style={styles.floating}>{floating}</View>}
      <GestureDetector gesture={pan}>
        <View>
          <View style={styles.handleArea}>
            <View style={styles.handle} />
          </View>
          {header}
        </View>
      </GestureDetector>
      <View style={styles.body}>{children}</View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    backgroundColor: colors.background,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: -2 },
    elevation: 8,
  },
  handleArea: { alignItems: 'center', paddingTop: 8, paddingBottom: 6 },
  handle: { width: 40, height: 5, borderRadius: 3, backgroundColor: colors.line },
  body: { flex: 1 },
  floating: { position: 'absolute', right: 16, top: -56 },
});
