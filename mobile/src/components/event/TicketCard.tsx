import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import type { EventOccurrence } from '@/api/events';
import { Touchable } from '@/components/Touchable';
import { VenuePhoto } from '@/components/venue/VenuePhoto';
import { eventTimeText, ticketDateText } from '@/format/event';
import { useText } from '@/i18n';
import { colors } from '@/theme';

type Props = {
  event: EventOccurrence;
  /** 저장한 행사 목록: 점선 아래 오른쪽에 저장 버튼 (누르면 저장 취소) */
  bookmark?: { saved: boolean; onPress: () => void };
  /** 끝난 행사: 흐리게 */
  ended?: boolean;
};

/** 티켓처럼 생긴 행사 카드: 위는 포스터 · 행사 정보, 점선 아래는 날짜. 실제 입장권이 아니라 모양만 빌린 것 */
export function TicketCard({ event, bookmark, ended = false }: Props) {
  const t = useText().event;
  const time = eventTimeText(event.startsAt, event.endsAt, t);
  // 저장 버튼은 카드(누르면 상세) 안에 넣지 않고 위에 겹친다 — 버튼 안에 버튼을 두지 않으려고
  return (
    <View style={[styles.wrap, ended && styles.ended]}>
      <Touchable
        label={t.cardDetail(`${event.title}, ${event.place.neighborhood.name} ${event.place.name}, ${time}`)}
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
          <Text style={styles.date}>
            {ended ? t.endedPrefix : ''}
            {ticketDateText(event.startsAt)}
          </Text>
          {!bookmark && <MaterialCommunityIcons name="ticket-outline" size={18} color={colors.muted} />}
        </View>
      </Touchable>
      {bookmark && (
        <Touchable
          label={bookmark.saved ? t.unsaveOf(event.title) : t.saveOf(event.title)}
          selected={bookmark.saved}
          onPress={bookmark.onPress}
          style={styles.bookmark}>
          <Ionicons name={bookmark.saved ? 'bookmark' : 'bookmark-outline'} size={19} color={colors.ink} />
        </Touchable>
      )}
    </View>
  );
}

/** 불러오는 동안 카드 자리에 보이는 회색 틀 */
export function TicketCardSkeleton() {
  return (
    <View style={[styles.card, styles.wrap]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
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
  wrap: { marginBottom: 12 },
  ended: { opacity: 0.55 },
  card: {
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
  bookmark: { position: 'absolute', right: 2, bottom: 0, width: 44, height: 40, alignItems: 'center', justifyContent: 'center' },
  bone: { borderRadius: 4, backgroundColor: colors.skeleton },
  boneText: { gap: 8 },
});
