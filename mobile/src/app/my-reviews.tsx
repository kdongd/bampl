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
import { useAuth } from '@/state/Auth';
import { colors, screenPadding } from '@/theme';

/** 내가 작성한 리뷰: 매장 · 별점 · 고친 날. 누르면 매장 상세(리뷰를 고칠 수 있는 곳) */
export default function MyReviewsScreen() {
  const { signedIn } = useAuth();
  const reviews = useQuery({ queryKey: MY_REVIEWS_KEY, queryFn: getMyReviews, enabled: signedIn });

  return (
    <View style={styles.screen}>
      <BackHeader title="내가 작성한 리뷰" />
      {reviews.isPending ? (
        <LoadingView />
      ) : reviews.isError ? (
        <ErrorView message="리뷰를 불러오지 못했어요." onRetry={() => reviews.refetch()} />
      ) : (
        <FlatList
          data={reviews.data}
          keyExtractor={(review) => String(review.venueId)}
          contentContainerStyle={styles.content}
          renderItem={({ item }) => <ReviewRow review={item} />}
          ListEmptyComponent={
            <IconMessage
              icon="edit-3"
              message="아직 작성한 리뷰가 없어요."
              action={{ label: '매장 둘러보기', onPress: () => router.navigate('/') }}
            />
          }
        />
      )}
    </View>
  );
}

function ReviewRow({ review }: { review: MyReview }) {
  return (
    <Touchable label={`${review.venueName} 리뷰`} onPress={() => router.push(`/venues/${review.venueId}`)} style={styles.row}>
      <View style={styles.text}>
        <Text numberOfLines={1} style={styles.name}>
          {review.venueName}
        </Text>
        <View style={styles.meta}>
          <Text accessibilityLabel={`별점 ${review.rating}점`} style={styles.stars}>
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
