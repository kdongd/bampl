import { FlatList, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';

import { confirm } from '@/components/confirm';
import { BackHeader } from '@/components/Headers';
import { IconMessage } from '@/components/IconMessage';
import { RecentVenueCard } from '@/components/my/RecentVenueCard';
import { Touchable } from '@/components/Touchable';
import { text, useText } from '@/i18n';
import { clearRecentVenues, useRecentVenues } from '@/state/recentVenues';
import { colors, screenPadding, touchSize, typography } from '@/theme';

const GRID_GAP = 12;

/** 최근 본 매장 전체: 최근에 본 순 2열. 이 기기에만 남은 기록 */
export default function RecentScreen() {
  const { width } = useWindowDimensions();
  const recent = useRecentVenues();
  const saved = useText().saved;
  const t = saved.recent;
  const cardWidth = (width - screenPadding * 2 - GRID_GAP) / 2;

  const askClear = async () => {
    const r = text().saved.recent;
    if (await confirm(r.clearTitle, r.clearMessage, r.clearOk)) clearRecentVenues();
  };

  return (
    <View style={styles.screen}>
      <BackHeader title={t.title} />
      <FlatList
        data={recent}
        keyExtractor={(venue) => String(venue.id)}
        numColumns={2}
        columnWrapperStyle={styles.gridRow}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          recent.length > 0 ? (
            <View style={styles.head}>
              <Text style={typography.meta}>{t.count(recent.length)}</Text>
              <Touchable label={t.clearAll} onPress={askClear} style={styles.clear}>
                <Text style={styles.clearText}>{t.clearAllShort}</Text>
              </Touchable>
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          <IconMessage
            icon="clock"
            message={t.empty}
            action={{ label: saved.browseVenues, onPress: () => router.navigate('/') }}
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
