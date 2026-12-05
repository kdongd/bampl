import Feather from '@expo/vector-icons/Feather';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { getMyReviews, MY_REVIEWS_KEY, type MyReview } from '@/api/venues';
import { BackHeader } from '@/components/Headers';
import { IconMessage } from '@/components/IconMessage';
import { ErrorView, LoadingView } from '@/components/StateView';
import { Touchable } from '@/components/Touchable';
import { seoulDateText } from '@/format/saved';
import { useText } from '@/i18n';
import { useAuth } from '@/state/Auth';
import { colors, screenPadding } from '@/theme';

/** 내가 작성한 리뷰: 매장 · 별점 · 고친 날. 누르면 그 리뷰를 고치는 화면 */
export default function MyReviewsScreen() {
  const t = useText().review;
  const { signedIn } = useAuth();
  const reviews = useQuery({ queryKey: MY_REVIEWS_KEY, queryFn: getMyReviews, enabled: signedIn });

  return (
    <View style={styles.screen}>
      <BackHeader title={t.mine} />
      {reviews.isPending ? (
        <LoadingView />
      ) : reviews.isError ? (
        <ErrorView message={t.listError} onRetry={() => reviews.refetch()} />
      ) : (
        <FlatList
          data={reviews.data}
          keyExtractor={(review) => String(review.venueId)}
          contentContainerStyle={styles.content}
          renderItem={({ item }) => <ReviewRow review={item} />}
          ListEmptyComponent={
            <IconMessage
              icon="edit-3"
              message={t.noneYet}
              action={{ label: t.browse, onPress: () => router.navigate('/') }}
            />
          }
        />
      )}
    </View>
  );
}

function ReviewRow({ review }: { review: MyReview }) {
  const t = useText().review;
  return (
    <Touchable label={t.reviewOf(review.venueName)} onPress={() => router.push(`/review/${review.venueId}`)} style={styles.row}>
      <View style={styles.text}>
        <Text numberOfLines={1} style={styles.name}>
          {review.venueName}
        </Text>
        <View style={styles.meta}>
          <Text accessibilityLabel={t.stars(review.rating)} style={styles.stars}>
            {'★'.repeat(review.rating)}
            <Text style={styles.starsOff}>{'★'.repeat(5 - review.rating)}</Text>
          </Text>
          <Text style={styles.date}>{seoulDateText(review.updatedAt)}</Text>
        </View>
      </View>
      <Feather name="chevron-right" size={18} color={colors.muted} />
    </Touchable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: screenPadding, paddingBottom: 40 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  text: { flex: 1, gap: 5 },
  name: { fontSize: 16, fontWeight: '700', color: colors.ink },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stars: { fontSize: 13, letterSpacing: 1, color: colors.ink },
  starsOff: { color: colors.line },
  date: { fontSize: 12, color: colors.muted },
});
