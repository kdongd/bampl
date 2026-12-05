import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import * as Linking from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { ApiError } from '@/api/client';
import { getEvent, type EventDetail } from '@/api/events';
import { DateTile } from '@/components/event/DateTile';
import { BackHeader } from '@/components/Headers';
import { RefreshableScroll } from '@/components/RefreshableScroll';
import { DetailSkeleton } from '@/components/Skeleton';
import { EmptyView, ErrorView } from '@/components/StateView';
import { Touchable } from '@/components/Touchable';
import { useEventSave } from '@/hooks/useEventSave';
import { eventDateText, eventTimeText, repeatText } from '@/format/event';
import { useText } from '@/i18n';
import { useAuth } from '@/state/Auth';
import { colors, screenPadding, touchSize } from '@/theme';

/** 행사 상세: 포스터 · 종류 · 제목 · 장소 · 반복 · 다가오는 날짜 · 예매 링크 */
export default function EventDetailScreen() {
  const { eventId } = useLocalSearchParams<{ eventId: string }>();
  const id = Number(eventId);
  const { signedIn } = useAuth();
  const t = useText().event.detail;
  // 로그인 여부에 따라 저장 표시가 달라지므로 키에 넣는다
  const event = useQuery({ queryKey: ['events', 'detail', id, signedIn], queryFn: () => getEvent(id), enabled: Number.isInteger(id) });

  const { width } = useWindowDimensions();
  const notFound = !Number.isInteger(id) || (event.error instanceof ApiError && event.error.status === 404);

  return (
    <View style={styles.screen}>
      <BackHeader title={t.title} />
      {notFound ? (
        <EmptyView message={t.notFound} />
      ) : event.isPending ? (
        <DetailSkeleton photoHeight={Math.round(Math.min(width, 600) * 1.25)} />
      ) : event.isError ? (
        <ErrorView message={t.loadError} onRetry={() => event.refetch()} />
      ) : (
        <RefreshableScroll
          refreshing={event.isRefetching}
          onRefresh={() => event.refetch()}
          contentContainerStyle={styles.content}>
          <Detail event={event.data} />
        </RefreshableScroll>
      )}
    </View>
  );
}

function Detail({ event }: { event: EventDetail }) {
  const t = useText().event;
  const repeat = repeatText(event, t);
  const next = event.upcoming[0];
  const venueId = event.place.venueId;
  const { saved, toggleSave } = useEventSave(event);

  return (
    <>
      {event.posterUrl && <Image source={event.posterUrl} contentFit="cover" style={styles.poster} />}
      <View style={styles.pad}>
        <Text style={styles.meta}>
          {event.categoryLabel} · {event.place.neighborhood.name}
        </Text>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{event.title}</Text>
          <Touchable
            label={saved ? t.detail.unsave : t.detail.save}
            selected={saved}
            onPress={toggleSave}
            style={styles.save}>
            <Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={24} color={colors.ink} />
          </Touchable>
        </View>
        {next && (
          <Text style={styles.when}>
            {eventDateText(next.startsAt, t)} {eventTimeText(next.startsAt, next.endsAt, t)}
          </Text>
        )}
        {repeat && <Text style={styles.repeat}>{repeat}</Text>}

        <Touchable
          label={venueId ? t.detail.viewVenue(event.place.name) : event.place.name}
          role="link"
          disabled={!venueId}
          onPress={() => venueId && router.push(`/venues/${venueId}`)}
          style={styles.place}>
          <Feather name="map-pin" size={18} color={colors.ink} />
          <View style={styles.placeText}>
            <Text style={styles.placeName}>{event.place.name}</Text>
            {event.place.address && <Text style={styles.address}>{event.place.address}</Text>}
          </View>
          {venueId && <Feather name="chevron-right" size={20} color={colors.muted} />}
        </Touchable>

        {event.bookingUrl && (
          <Touchable label={t.detail.booking} role="link" onPress={() => void Linking.openURL(event.bookingUrl!)} style={styles.booking}>
            <Feather name="external-link" size={17} color={colors.onAccent} />
            <Text style={styles.bookingText}>{t.detail.booking}</Text>
          </Touchable>
        )}

        <Text accessibilityRole="header" style={styles.section}>
          {t.detail.upcoming}
        </Text>
        {event.upcoming.length ? (
          event.upcoming.map((session) => (
            <View key={session.startsAt} style={styles.session}>
              <DateTile startsAt={session.startsAt} />
              <View>
                <Text style={styles.sessionDate}>{eventDateText(session.startsAt, t)}</Text>
                <Text style={styles.sessionTime}>{eventTimeText(session.startsAt, session.endsAt, t)}</Text>
              </View>
            </View>
          ))
        ) : (
          <Text style={styles.none}>{t.detail.ended}</Text>
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 40 },
  poster: { width: '100%', aspectRatio: 4 / 5, backgroundColor: colors.panel },
  pad: { paddingHorizontal: screenPadding, paddingTop: 16 },
  meta: { fontSize: 13, color: colors.muted },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  save: { width: touchSize, height: touchSize, alignItems: 'center', justifyContent: 'center', marginRight: -10 },
  title: { flex: 1, marginTop: 4, fontSize: 24, fontWeight: '800', letterSpacing: -0.7, color: colors.ink },
  when: { marginTop: 8, fontSize: 15, fontWeight: '600', color: colors.ink },
  repeat: { marginTop: 4, fontSize: 14, color: colors.muted },
  place: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 16,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: colors.panel,
  },
  placeText: { flex: 1, gap: 2, paddingVertical: 10 },
  placeName: { fontSize: 15, fontWeight: '700', color: colors.ink },
  address: { fontSize: 13, color: colors.muted },
  booking: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 10,
    borderRadius: 12,
    backgroundColor: colors.accent,
  },
  bookingText: { fontSize: 16, fontWeight: '700', color: colors.onAccent },
  section: { marginTop: 24, marginBottom: 6, fontSize: 19, fontWeight: '700', color: colors.ink },
  session: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  sessionDate: { fontSize: 15, fontWeight: '600', color: colors.ink },
  sessionTime: { fontSize: 13, color: colors.muted },
  none: { fontSize: 14, color: colors.muted },
});
