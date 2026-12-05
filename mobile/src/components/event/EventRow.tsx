import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import type { EventOccurrence } from '@/api/events';
import { Touchable } from '@/components/Touchable';
import { eventTimeText } from '@/format/event';
import { useText } from '@/i18n';
import { colors } from '@/theme';

import { DateTile } from './DateTile';

/** 행사 목록 한 줄: 날짜 칸 · 종류 · 장소 · 제목 · 시각 */
export function EventRow({ event }: { event: EventOccurrence }) {
  const t = useText().event;
  return (
    <Touchable label={t.cardDetail(event.title)} onPress={() => router.push(`/events/${event.eventId}`)} style={styles.row}>
      <DateTile startsAt={event.startsAt} />
      <View style={styles.text}>
        <Text numberOfLines={1} style={styles.meta}>
          {event.categoryLabel} · {event.place.neighborhood.name} {event.place.name}
        </Text>
        <Text numberOfLines={2} style={styles.title}>
          {event.title}
        </Text>
        <Text style={styles.time}>{eventTimeText(event.startsAt, event.endsAt, t)}</Text>
      </View>
    </Touchable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 64,
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  text: { flex: 1, gap: 3 },
  meta: { fontSize: 12, color: colors.muted },
  title: { fontSize: 16, fontWeight: '700', color: colors.ink },
  time: { fontSize: 13, color: colors.ink },
});
