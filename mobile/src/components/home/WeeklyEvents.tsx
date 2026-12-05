import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import type { EventOccurrence } from '@/api/events';
import { Touchable } from '@/components/Touchable';
import { useText } from '@/i18n';
import { VenuePhoto } from '@/components/venue/VenuePhoto';
import { featuredDateText } from '@/format/event';
import { colors, photoShade, screenPadding } from '@/theme';

/** 포스터 카드 너비 · 세로 비율 (3:4 세로 포스터) */
const CARD_WIDTH = 156;
const POSTER_RATIO = 4 / 3;

/**
 * 홈 "이번 주 이벤트" 가로 포스터 줄 (최대 10개).
 * 포스터 위 아래쪽에 날짜 · 시작 시각, 포스터 밑에 종류 · 제목 · 동네와 장소.
 */
export function WeeklyEvents({ events }: { events: EventOccurrence[] }) {
  const t = useText().home;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
      {events.map((event) => (
        <Touchable
          key={`${event.eventId}-${event.startsAt}`}
          label={t.detail(`${event.title}, ${featuredDateText(event.startsAt)}, ${event.place.name}`)}
          onPress={() => router.push(`/events/${event.eventId}`)}
          style={styles.card}>
          <View style={styles.poster}>
            <VenuePhoto uri={event.posterUrl} style={StyleSheet.absoluteFill} iconSize={28} />
            <LinearGradient colors={photoShade} locations={[0.55, 1]} style={StyleSheet.absoluteFill} />
            <Text numberOfLines={1} style={styles.date}>
              {featuredDateText(event.startsAt)}
            </Text>
          </View>
          <Text numberOfLines={1} style={styles.category}>
            {event.categoryLabel}
          </Text>
          {/* 한글이 단어 중간에서 끊기지 않게 (iOS) */}
          <Text numberOfLines={2} lineBreakStrategyIOS="hangul-word" style={styles.title}>
            {event.title}
          </Text>
          <Text numberOfLines={1} style={styles.place}>
            {event.place.neighborhood.name} · {event.place.name}
          </Text>
        </Touchable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  rail: { paddingHorizontal: screenPadding, paddingTop: 4, gap: 12 },
  card: { width: CARD_WIDTH },
  poster: {
    width: CARD_WIDTH,
    height: CARD_WIDTH * POSTER_RATIO,
    borderRadius: 12,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    backgroundColor: colors.panel,
  },
  date: { margin: 10, fontSize: 12, fontWeight: '700', letterSpacing: 0.2, color: colors.onAccent },
  category: { marginTop: 8, fontSize: 12, color: colors.muted },
  title: { marginTop: 2, minHeight: 40, fontSize: 15, lineHeight: 20, fontWeight: '700', color: colors.ink },
  place: { marginTop: 2, fontSize: 13, color: colors.muted },
});
