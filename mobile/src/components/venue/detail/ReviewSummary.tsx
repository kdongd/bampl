import Feather from '@expo/vector-icons/Feather';
import { StyleSheet, Text, View } from 'react-native';

import type { VenueReviews } from '@/api/venues';
import { ActionButton } from '@/components/ActionButton';
import { useText } from '@/i18n';
import { colors } from '@/theme';

/** 태그는 많은 순으로 이만큼만 */
const MAX_TAGS = 8;

/**
 * 리뷰 탭: 별점 · "이런 점이 좋았어요" 막대 · 질문 답 요약.
 * 리뷰는 글 없이 별점과 태그로만 쓴다. 별점 평균은 리뷰 5개부터 보인다.
 * 맨 위 버튼으로 리뷰를 쓰거나, 이미 썼으면 고친다.
 */
export function ReviewSummary({ reviews, onWrite }: { reviews: VenueReviews; onWrite: () => void }) {
  const t = useText().venue;
  const { rating, tags, questions, myReview } = reviews;
  const writeButton = (
    <ActionButton icon="edit-3" label={myReview ? t.reviews.editMine : t.reviews.write} onPress={onWrite} />
  );

  if (rating.count === 0) {
    return (
      <View style={styles.wrap}>
        <Text style={styles.empty}>{t.reviews.empty}</Text>
        {writeButton}
      </View>
    );
  }

  const top = tags.slice(0, MAX_TAGS);
  return (
    <View style={styles.wrap}>
      {writeButton}
      <View style={styles.score}>
        <Feather name="star" size={22} color={colors.ink} />
        {rating.average !== null ? (
          <Text style={styles.average}>{rating.average.toFixed(1)}</Text>
        ) : (
          <Text style={styles.pending}>{t.reviews.ratingPending}</Text>
        )}
        <Text style={styles.count}>{t.format.reviews(rating.count)}</Text>
      </View>

      {top.length > 0 && (
        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.heading}>
            {t.reviews.liked}
          </Text>
          {top.map((tag) => (
            <View key={tag.value} style={styles.bar}>
              <View
                style={[
                  styles.fill,
                  { width: `${Math.max(8, (tag.count / rating.count) * 100)}%` },
                  tag.feature && styles.fillFeature,
                ]}
              />
              <Text numberOfLines={1} style={[styles.barLabel, tag.feature && styles.bold]}>
                {tag.label}
              </Text>
              <Text style={[styles.barCount, tag.feature && styles.bold]}>{tag.count}</Text>
            </View>
          ))}
        </View>
      )}

      {questions.map((question) => (
        <View key={question.value} style={styles.section}>
          <Text accessibilityRole="header" style={styles.heading}>
            {question.label}
          </Text>
          <View style={styles.answers}>
            {question.answers.map((answer) => (
              <View key={answer.value} style={styles.answer}>
                <Text style={styles.answerLabel}>{answer.label}</Text>
                <Text style={styles.answerPercent}>
                  {Math.round((answer.count / question.answeredCount) * 100)}%
                </Text>
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 24 },
  empty: { paddingTop: 24, fontSize: 14, color: colors.muted, textAlign: 'center' },
  score: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  average: { fontSize: 28, fontWeight: '800', color: colors.ink, letterSpacing: -0.5 },
  pending: { flexShrink: 1, fontSize: 14, color: colors.ink },
  count: { marginLeft: 'auto', fontSize: 14, color: colors.muted },
  section: { gap: 8 },
  heading: { fontSize: 16, fontWeight: '700', color: colors.ink },
  bar: {
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: colors.panel,
  },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: '#E8E6E3' },
  fillFeature: { backgroundColor: '#DAD7D3' },
  barLabel: { flex: 1, fontSize: 14, color: colors.ink },
  barCount: { fontSize: 14, color: colors.muted },
  bold: { fontWeight: '700', color: colors.ink },
  answers: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  answer: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
  },
  answerLabel: { fontSize: 14, color: colors.ink },
  answerPercent: { fontSize: 14, fontWeight: '700', color: colors.ink },
});
