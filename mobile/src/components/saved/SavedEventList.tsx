import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { RefreshControl, SectionList, StyleSheet, Text } from 'react-native';

import { getMySavedEvents, MY_EVENT_SAVES_KEY, type SavedEvent } from '@/api/events';
import { TicketCard, TicketCardSkeleton } from '@/components/event/TicketCard';
import { Skeleton } from '@/components/Skeleton';
import { IconMessage } from '@/components/IconMessage';
import { ErrorView } from '@/components/StateView';
import { useEventSave } from '@/hooks/useEventSave';
import { useText } from '@/i18n';
import { colors, screenPadding, typography } from '@/theme';

/** 세이브 · 행사 탭: 다가오는 행사(가까운 순) 다음에 지난 행사. 서버가 이 순서로 준다 */
export function SavedEventList() {
  const t = useText().saved.events;
  const saves = useQuery({ queryKey: MY_EVENT_SAVES_KEY, queryFn: getMySavedEvents });

  if (saves.isPending) {
    return (
      <Skeleton style={styles.content}>
        <TicketCardSkeleton />
        <TicketCardSkeleton />
      </Skeleton>
    );
  }
  if (saves.isError) {
    return <ErrorView message={t.loadError} onRetry={() => saves.refetch()} />;
  }
  if (saves.data.length === 0) {
    return (
      <IconMessage
        icon="calendar"
        message={t.empty}
        action={{ label: t.browse, onPress: () => router.navigate('/events') }}
      />
    );
  }

  const upcoming = saves.data.filter((event) => !event.ended);
  const ended = saves.data.filter((event) => event.ended);
  const sections = [
    { title: t.upcoming, data: upcoming },
    { title: t.ended, data: ended },
  ].filter((section) => section.data.length > 0);

  return (
    <SectionList
      sections={sections}
      keyExtractor={(event) => String(event.eventId)}
      contentContainerStyle={styles.content}
      stickySectionHeadersEnabled={false}
      renderSectionHeader={({ section }) => (
        <Text accessibilityRole="header" style={[typography.sectionTitle, styles.sectionTitle]}>
          {section.title}
        </Text>
      )}
      renderItem={({ item }) => <SavedEventCard event={item} />}
      refreshControl={
        <RefreshControl
          refreshing={saves.isRefetching}
          onRefresh={() => void saves.refetch()}
          tintColor={colors.icon}
          colors={[colors.icon]}
        />
      }
    />
  );
}

/** 저장 버튼이 달린 티켓 카드. 저장을 풀면 목록을 다시 받아 빠진다 */
function SavedEventCard({ event }: { event: SavedEvent }) {
  const { saved, toggleSave } = useEventSave({ id: event.eventId, saved: true });
  return <TicketCard event={event} ended={event.ended} bookmark={{ saved, onPress: toggleSave }} />;
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: screenPadding, paddingBottom: 28 },
  sectionTitle: { paddingTop: 16, paddingBottom: 10 },
});
