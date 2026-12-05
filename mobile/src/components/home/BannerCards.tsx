import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, FlatList, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Touchable } from '@/components/Touchable';
import { useText } from '@/i18n';
import { VenuePhoto } from '@/components/venue/VenuePhoto';
import { colors, photoShade, screenPadding } from '@/theme';

const GAP = 10;
/** 옆으로 넘기는 카드 너비: 화면의 88% (다음 카드가 살짝 보인다) */
const CARD_WIDTH_RATIO = 0.88;
/** 카드 높이 = 너비 × 0.85 */
const CARD_HEIGHT_RATIO = 0.85;
/** 웹에서 화면이 넓어도 카드가 너무 커지지 않게 */
const MAX_CARD_WIDTH = 520;
/** 가만히 두면 다음 카드로 넘어가는 간격 (ms) */
const AUTO_SLIDE_MS = 5500;

/** 화면 너비에 맞춘 카드 크기. 불러오는 동안 그리는 뼈대도 같은 크기를 쓴다 */
export function bannerCardSize(screenWidth: number) {
  const width = Math.min(screenWidth * CARD_WIDTH_RATIO, MAX_CARD_WIDTH);
  return { width, height: width * CARD_HEIGHT_RATIO, gap: GAP };
}

export type BannerItem = {
  venueId: number;
  photoUrl: string | null;
  /** 사진 왼쪽 위 작은 표시 (예: "1위", "NEW") */
  badge: string;
  /** 돈 내고 올린 매장이면 true — 사진 오른쪽 위에 "광고"를 붙인다 */
  ad?: boolean;
  title: string;
  meta: string;
};

/** 큰 사진 카드: 사진 아래쪽을 어둡게 깔고 이름 · 설명을 사진 위에 쓴다. 누르면 매장 상세 */
export function BannerCard({ item, width, counter }: { item: BannerItem; width: number; counter?: string }) {
  const t = useText().home;
  return (
    <Touchable
      label={t.detail(`${item.ad ? t.adPrefix : ''}${item.badge} ${item.title}, ${item.meta}`)}
      onPress={() => router.push(`/venues/${item.venueId}`)}
      style={[styles.card, { width, height: width * CARD_HEIGHT_RATIO }]}>
      <VenuePhoto uri={item.photoUrl} style={StyleSheet.absoluteFill} iconSize={32} />
      <LinearGradient colors={photoShade} locations={[0.35, 1]} style={StyleSheet.absoluteFill} />
      <View style={styles.badge}>
        <Text style={styles.badgeText}>{item.badge}</Text>
      </View>
      {item.ad && (
        <View style={styles.ad}>
          <Text style={styles.pillText}>{t.ad}</Text>
        </View>
      )}
      <View style={styles.info}>
        <Text numberOfLines={1} style={styles.title}>
          {item.title}
        </Text>
        <View style={styles.bottom}>
          <Text numberOfLines={1} style={styles.meta}>
            {item.meta}
          </Text>
          {counter && (
            <View style={styles.pill}>
              <Text style={styles.pillText}>{counter}</Text>
            </View>
          )}
        </View>
      </View>
    </Touchable>
  );
}

/** 홈 '추천'의 큰 카드 줄. 옆으로 넘겨 보고(가만히 두면 5.5초마다 자동으로 넘어감), 오른쪽 아래에 "1 / 5" */
export function BannerCards({ items, active = true }: { items: BannerItem[]; /** 화면에 보일 때만 자동으로 넘긴다 */ active?: boolean }) {
  const { width } = useWindowDimensions();
  const cardWidth = bannerCardSize(width).width;
  const stride = cardWidth + GAP;
  const list = useRef<FlatList<BannerItem>>(null);
  const [index, setIndex] = useState(0);
  /** 손으로 넘기는 동안에는 자동으로 넘기지 않는다 */
  const [dragging, setDragging] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  // 기기에서 '동작 줄이기'를 켰으면 자동으로 넘기지 않는다
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => subscription.remove();
  }, []);

  // 가만히 두면 5.5초마다 다음 카드로, 마지막 다음은 처음으로. 카드가 바뀌거나 손을 대면 다시 5.5초를 센다
  useEffect(() => {
    if (!active || items.length < 2 || dragging || reduceMotion) return;
    const timer = setTimeout(() => {
      const next = (index + 1) % items.length;
      list.current?.scrollToOffset({ offset: next * stride, animated: true });
      setIndex(next);
    }, AUTO_SLIDE_MS);
    return () => clearTimeout(timer);
  }, [active, index, items.length, dragging, reduceMotion, stride]);

  return (
    <FlatList
      ref={list}
      horizontal
      data={items}
      keyExtractor={(item) => String(item.venueId)}
      showsHorizontalScrollIndicator={false}
      snapToInterval={stride}
      snapToAlignment="start"
      decelerationRate="fast"
      disableIntervalMomentum
      contentContainerStyle={styles.row}
      onScrollBeginDrag={() => setDragging(true)}
      onScrollEndDrag={() => setDragging(false)}
      onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / stride))}
      renderItem={({ item, index: position }) => (
        <BannerCard item={item} width={cardWidth} counter={`${position + 1} / ${items.length}`} />
      )}
    />
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: screenPadding, paddingTop: 4, gap: GAP },
  card: { borderRadius: 16, overflow: 'hidden', backgroundColor: colors.panel },
  badge: {
    position: 'absolute',
    top: 14,
    left: 14,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: colors.accent,
  },
  badgeText: { fontSize: 12, fontWeight: '800', letterSpacing: 0.4, color: colors.onAccent },
  ad: {
    position: 'absolute',
    top: 14,
    right: 14,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    backgroundColor: colors.onPhotoPill,
  },
  info: { position: 'absolute', left: 18, right: 14, bottom: 16, gap: 6 },
  title: { fontSize: 26, fontWeight: '800', letterSpacing: -0.6, color: colors.onAccent },
  bottom: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  meta: { flex: 1, fontSize: 14, color: colors.onAccentMuted },
  pill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12, backgroundColor: colors.onPhotoPill },
  pillText: { fontSize: 12, fontWeight: '600', color: colors.onAccent },
});
