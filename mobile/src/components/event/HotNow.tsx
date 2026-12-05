import Feather from '@expo/vector-icons/Feather';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { getThisWeekEvents, type EventOccurrence } from '@/api/events';
import { Touchable } from '@/components/Touchable';
import { VenuePhoto } from '@/components/venue/VenuePhoto';
import { featuredDateText } from '@/format/event';
import { useText } from '@/i18n';
import { colors, screenPadding, typography } from '@/theme';

const GAP = 10;
/** 웹에서 화면이 넓어도 카드가 너무 커지지 않게 */
const MAX_CARD_WIDTH = 520;

/**
 * HOT NOW: 이번 주 눈에 띄게 보여 줄 행사 카드를 옆으로 넘겨 본다.
 * 나중에 광고로 받은 행사가 들어갈 자리. 지금은 홈 '이번 주 행사'와 같은 목록(가까운 순)을 쓴다.
 * 위 필터와 상관없이 늘 같은 목록이다.
 */
export function HotNow() {
  const { width } = useWindowDimensions();
  const cardWidth = Math.min((width - screenPadding * 2) * 0.92, MAX_CARD_WIDTH);
  const [index, setIndex] = useState(0);
  const events = useQuery({ queryKey: ['events', 'this-week'], queryFn: getThisWeekEvents });

  // 불러오지 못했거나 비어 있으면 칸 자체를 숨긴다 (아래 목록은 그대로)
  if (!events.data?.length) return null;

  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.title}>
        HOT NOW
      </Text>
      <FlatList
        horizontal
        data={events.data}
        keyExtractor={(item) => `${item.eventId}-${item.startsAt}`}
        renderItem={({ item }) => <HotCard event={item} width={cardWidth} />}
        showsHorizontalScrollIndicator={false}
        snapToInterval={cardWidth + GAP}
        snapToAlignment="start"
        decelerationRate="fast"
        disableIntervalMomentum
        contentContainerStyle={styles.row}
        style={styles.list}
        onScroll={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / (cardWidth + GAP)))}
        scrollEventThrottle={32}
      />
      {events.data.length > 1 && (
        <View style={styles.dots} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {events.data.map((item, i) => (
            <View key={`${item.eventId}-${item.startsAt}`} style={[styles.dot, i === index && styles.dotOn]} />
          ))}
        </View>
      )}
    </View>
  );
}

/** 위는 16:9 사진, 아래는 검은 바탕 정보. 통째로 누르면 행사 상세 */
function HotCard({ event, width }: { event: EventOccurrence; width: number }) {
  const t = useText().event;
  const place = `${event.place.neighborhood.name} · ${event.place.name}`;
  return (
    <Touchable
      label={t.cardDetail(`${event.title}, ${place}`)}
      onPress={() => router.push(`/events/${event.eventId}`)}
      style={[styles.card, { width }]}>
      <VenuePhoto uri={event.posterUrl} style={{ width, height: (width * 9) / 16 }} iconSize={28} />
      <View style={styles.info}>
        <View style={styles.text}>
          <Text style={styles.date}>{featuredDateText(event.startsAt)}</Text>
          <Text numberOfLines={1} style={styles.name}>
            {event.title}
          </Text>
          <Text numberOfLines={1} style={styles.place}>
            {place}
          </Text>
        </View>
        <Feather name="arrow-up-right" size={24} color={colors.onAccent} />
      </View>
    </Touchable>
  );
}

const styles = StyleSheet.create({
  section: { paddingTop: 14, paddingBottom: 8 },
  title: { ...typography.title },
  // 목록 좌우 여백(screenPadding) 밖까지 카드가 넘어가 보이게 한다
  list: { marginHorizontal: -screenPadding, marginTop: 12 },
  row: { paddingHorizontal: screenPadding, gap: GAP },
  card: { borderRadius: 14, overflow: 'hidden', backgroundColor: colors.accent },
  info: { flexDirection: 'row', alignItems: 'flex-end', gap: 12, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14 },
  text: { flex: 1, gap: 4 },
  date: { fontSize: 12, fontWeight: '500', color: colors.onAccentMuted },
  name: { fontSize: 19, fontWeight: '800', letterSpacing: -0.4, color: colors.onAccent },
  place: { fontSize: 13, color: colors.onAccentMuted },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 5, marginTop: 12 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.outline },
  dotOn: { width: 18, backgroundColor: colors.ink },
});
