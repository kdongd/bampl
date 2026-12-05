import { useEffect, useState, type ReactNode } from 'react';
import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  useWindowDimensions,
  View,
  type DimensionValue,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { bannerCardSize } from '@/components/home/BannerCards';
import { useText } from '@/i18n';
import { colors, screenPadding } from '@/theme';

/** 한 번 흐려졌다 돌아오는 시간 (ms) */
const PULSE_MS = 800;
/** 가장 흐릴 때의 진하기 */
const PULSE_LOW = 0.45;

/**
 * 불러오는 동안 실제 화면 자리에 회색 뼈대를 그려 둔다.
 * 안에 든 뼈대가 모두 같은 박자로 숨 쉬듯 흐려졌다 돌아온다.
 */
export function Skeleton({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useText().common;
  const [pulse] = useState(() => new Animated.Value(1));

  useEffect(() => {
    const step = (toValue: number) =>
      Animated.timing(pulse, {
        toValue,
        duration: PULSE_MS,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: Platform.OS !== 'web',
      });
    const loop = Animated.loop(Animated.sequence([step(PULSE_LOW), step(1)]));
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <Animated.View accessible accessibilityRole="progressbar" accessibilityLabel={t.loading} style={[style, { opacity: pulse }]}>
      {children}
    </Animated.View>
  );
}

/** 뼈대 한 조각 (글자 줄, 사진 칸, 동그라미 …) */
export function Bone({
  width = '100%',
  height,
  radius = 6,
  style,
}: {
  width?: DimensionValue;
  height: DimensionValue;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[styles.bone, { width, height, borderRadius: radius }, style]} />;
}

/** 글자 몇 줄짜리 기본 뼈대. 모양을 따로 정하지 않은 화면에서 쓴다 */
export function LinesSkeleton({ lines = 3 }: { lines?: number }) {
  const widths: DimensionValue[] = ['70%', '92%', '55%', '80%', '40%'];
  return (
    <Skeleton style={styles.box}>
      {Array.from({ length: lines }, (_, i) => (
        <Bone key={i} width={widths[i % widths.length]} height={14} />
      ))}
    </Skeleton>
  );
}

/** 사진 + 글자 세 줄 목록 (매장 목록, 순위 목록) */
export function RowsSkeleton({
  count = 5,
  thumb = 72,
  rank = false,
  padded = false,
}: {
  count?: number;
  /** 사진 한 변 */
  thumb?: number;
  /** 왼쪽에 순위 숫자 칸 */
  rank?: boolean;
  /** 목록 바깥에 좌우 여백이 없을 때 */
  padded?: boolean;
}) {
  return (
    <Skeleton style={padded && styles.padded}>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={styles.row}>
          {rank && <Bone width={20} height={20} radius={4} />}
          <Bone width={thumb} height={thumb} radius={thumb > 64 ? 8 : 10} />
          <View style={styles.rowText}>
            <Bone width="35%" height={11} />
            <Bone width="65%" height={16} />
            <Bone width="45%" height={13} />
          </View>
        </View>
      ))}
    </Skeleton>
  );
}

/** 2열 카드 (NEW · 매장 탐색 격자) */
export function GridSkeleton({ count = 4, cardWidth }: { count?: number; cardWidth: number }) {
  return (
    <Skeleton style={styles.grid}>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={{ width: cardWidth }}>
          <Bone height={cardWidth} radius={12} />
          <View style={styles.cardText}>
            <Bone width="40%" height={11} />
            <Bone width="75%" height={15} />
            <Bone width="55%" height={13} />
          </View>
        </View>
      ))}
    </Skeleton>
  );
}

/** 홈 맨 위 큰 카드 줄. 다음 카드가 옆에 살짝 보이는 것까지 같다 */
export function BannerSkeleton() {
  const { width: screenWidth } = useWindowDimensions();
  const { width, height, gap } = bannerCardSize(screenWidth);
  return (
    <Skeleton style={[styles.banner, { gap }]}>
      <Bone width={width} height={height} radius={16} />
      <Bone width={width} height={height} radius={16} />
    </Skeleton>
  );
}

/** 상세 화면: 큰 사진 + 이름 + 정보 줄 */
export function DetailSkeleton({ photoHeight }: { photoHeight: number }) {
  return (
    <Skeleton>
      <Bone height={photoHeight} radius={0} />
      <View style={styles.detailText}>
        <Bone width="30%" height={12} />
        <Bone width="60%" height={24} />
        <Bone width="45%" height={14} />
        <View style={styles.chips}>
          <Bone width={64} height={28} radius={14} />
          <Bone width={80} height={28} radius={14} />
          <Bone width={56} height={28} radius={14} />
        </View>
        <Bone width="90%" height={14} />
        <Bone width="75%" height={14} />
      </View>
    </Skeleton>
  );
}

/** 프로필: 동그라미 사진 + 이름 두 줄, 아래 메뉴 줄 */
export function ProfileSkeleton({ avatar = 60 }: { avatar?: number }) {
  return (
    <Skeleton style={styles.box}>
      <View style={styles.profileHead}>
        <Bone width={avatar} height={avatar} radius={avatar / 2} />
        <View style={styles.rowText}>
          <Bone width="40%" height={18} />
          <Bone width="60%" height={13} />
        </View>
      </View>
      {Array.from({ length: 4 }, (_, i) => (
        <Bone key={i} height={44} radius={10} />
      ))}
    </Skeleton>
  );
}

const styles = StyleSheet.create({
  bone: { backgroundColor: colors.skeleton },
  box: { paddingHorizontal: screenPadding, paddingVertical: 20, gap: 12 },
  padded: { paddingHorizontal: screenPadding },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  rowText: { flex: 1, gap: 7 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 20 },
  cardText: { paddingTop: 10, gap: 6 },
  banner: { flexDirection: 'row', paddingHorizontal: screenPadding, paddingTop: 4, overflow: 'hidden' },
  detailText: { paddingHorizontal: screenPadding, paddingVertical: 20, gap: 12 },
  chips: { flexDirection: 'row', gap: 8, paddingVertical: 4 },
  profileHead: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingBottom: 8 },
});
