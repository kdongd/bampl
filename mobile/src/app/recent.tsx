import { FlatList, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';

import { confirm } from '@/components/confirm';
import { BackHeader } from '@/components/Headers';
import { IconMessage } from '@/components/IconMessage';
import { RecentVenueCard } from '@/components/my/RecentVenueCard';
import { Touchable } from '@/components/Touchable';
import { clearRecentVenues, useRecentVenues } from '@/state/recentVenues';
import { colors, screenPadding, touchSize, typography } from '@/theme';

const GRID_GAP = 12;

/** 최근 본 매장 전체: 최근에 본 순 2열. 이 기기에만 남은 기록 */
export default function RecentScreen() {
  const { width } = useWindowDimensions();
  const recent = useRecentVenues();
  const cardWidth = (width - screenPadding * 2 - GRID_GAP) / 2;

  const askClear = async () => {
    if (await confirm('기록을 지울까요?', '최근 본 매장 기록을 모두 지워요.', '지우기')) clearRecentVenues();
  };

  return (
    <View style={styles.screen}>
      <BackHeader title="최근 본 매장" />
      <FlatList
        data={recent}
        keyExtractor={(venue) => String(venue.id)}
        numColumns={2}
        columnWrapperStyle={styles.gridRow}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          recent.length > 0 ? (
            <View style={styles.head}>
              <Text style={typography.meta}>최근에 본 순 · {recent.length}곳</Text>
              <Touchable label="기록 모두 지우기" onPress={askClear} style={styles.clear}>
                <Text style={styles.clearText}>모두 지우기</Text>
              </Touchable>
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          <IconMessage
            icon="clock"
            message="아직 본 매장이 없어요."
            action={{ label: '매장 둘러보기', onPress: () => router.navigate('/') }}
          />
        }
        renderItem={({ item }) => <RecentVenueCard venue={item} width={cardWidth} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: screenPadding, paddingBottom: 40 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 6 },
  clear: { height: touchSize, justifyContent: 'center' },
  clearText: { fontSize: 13, color: colors.muted, textDecorationLine: 'underline' },
  gridRow: { gap: GRID_GAP, marginBottom: 20 },
});
