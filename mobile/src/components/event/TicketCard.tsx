import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import type { EventOccurrence } from '@/api/events';
import { Touchable } from '@/components/Touchable';
import { VenuePhoto } from '@/components/venue/VenuePhoto';
import { eventTimeText, ticketDateText } from '@/format/event';
import { colors } from '@/theme';

/** 티켓처럼 생긴 행사 카드: 위는 포스터 · 행사 정보, 점선 아래는 날짜. 실제 입장권이 아니라 모양만 빌린 것 */
export function TicketCard({ event }: { event: EventOccurrence }) {
  const time = eventTimeText(event.startsAt, event.endsAt);
  return (
    <Touchable
      label={`${event.title}, ${event.place.neighborhood.name} ${event.place.name}, ${time} 상세`}
      onPress={() => router.push(`/events/${event.eventId}`)}
      style={styles.card}>
      <View style={styles.top}>
        <VenuePhoto uri={event.posterUrl} style={styles.poster} iconSize={20} />
        <View style={styles.text}>
          <Text numberOfLines={1} style={styles.category}>
            {event.categoryLabel}
          </Text>
          <Text numberOfLines={2} style={styles.title}>
            {event.title}
          </Text>
          <Text numberOfLines={1} style={styles.place}>
            {event.place.neighborhood.name} · {event.place.name}
          </Text>
          <Text style={styles.time}>{time}</Text>
        </View>
      </View>
      <DashedLine />
      <View style={styles.bottom}>
        <Text style={styles.date}>{ticketDateText(event.startsAt)}</Text>
        <MaterialCommunityIcons name="ticket-outline" size={18} color={colors.muted} />
      </View>
    </Touchable>
  );
}

/** 불러오는 동안 카드 자리에 보이는 회색 틀 */
export function TicketCardSkeleton() {
  return (
    <View style={styles.card} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={styles.top}>
        <View style={[styles.poster, styles.bone]} />
        <View style={[styles.text, styles.boneText]}>
          <View style={[styles.bone, { width: '30%', height: 10 }]} />
          <View style={[styles.bone, { width: '80%', height: 16 }]} />
          <View style={[styles.bone, { width: '50%', height: 12 }]} />
          <View style={[styles.bone, { width: '40%', height: 12 }]} />
        </View>
      </View>
      <DashedLine />
      <View style={styles.bottom}>
        <View style={[styles.bone, { width: 110, height: 10 }]} />
      </View>
    </View>
  );
}

/** 절취선. 한쪽 테두리만 점선으로 그리면 iOS에서 안 나와서, 점선 상자의 윗부분만 잘라 보여 준다 */
function DashedLine() {
  return (
    <View style={styles.dashClip}>
      <View style={styles.dash} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 12,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.outline,
    backgroundColor: colors.background,
  },
  top: { flexDirection: 'row', gap: 14, padding: 12 },
  poster: { width: 72, height: 96, borderRadius: 8 },
  text: { flex: 1, gap: 3, paddingTop: 2 },
  category: { fontSize: 12, color: colors.muted },
  title: { fontSize: 16, fontWeight: '700', letterSpacing: -0.3, color: colors.ink },
  place: { fontSize: 13, color: colors.muted },
  time: { fontSize: 13, color: colors.ink },
  dashClip: { height: 1, marginHorizontal: 12, overflow: 'hidden' },
  dash: { height: 2, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.line },
  bottom: {
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  date: { fontSize: 11, fontWeight: '600', letterSpacing: 0.6, color: colors.muted },
  bone: { borderRadius: 4, backgroundColor: colors.panel },
  boneText: { gap: 8 },
});
