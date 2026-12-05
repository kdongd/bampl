import Feather from '@expo/vector-icons/Feather';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  deleteReview,
  getReviewOptions,
  getVenue,
  getVenueReviews,
  REVIEW_OPTIONS_KEY,
  writeReview,
  type MyReview,
  type ReviewInput,
  type ReviewOptions,
} from '@/api/venues';
import { Chip } from '@/components/Chip';
import { confirm } from '@/components/confirm';
import { BackHeader } from '@/components/Headers';
import { IconMessage } from '@/components/IconMessage';
import { ErrorView, LoadingView } from '@/components/StateView';
import { Touchable } from '@/components/Touchable';
import { canSubmitReview, QUESTION_FIELDS, reviewDraft, toggleAnswer, toggleTag } from '@/format/review';
import { useAuth } from '@/state/Auth';
import { colors, screenPadding } from '@/theme';

const STARS = [1, 2, 3, 4, 5];

/** 리뷰 쓰기 · 고치기: 별점 · 태그(꼭) · 선택 질문. 이미 썼으면 그 내용으로 채워서 연다 */
export default function ReviewScreen() {
  const { venueId } = useLocalSearchParams<{ venueId: string }>();
  const id = Number(venueId);
  const { ready, signedIn, openLogin } = useAuth();
  const options = useQuery({ queryKey: REVIEW_OPTIONS_KEY, queryFn: getReviewOptions, staleTime: Infinity });
  const reviews = useQuery({
    queryKey: ['venues', 'reviews', id],
    queryFn: () => getVenueReviews(id),
    enabled: signedIn && Number.isInteger(id),
  });
  // 매장 상세에서 받은 것을 그대로 쓴다 (제목 아래 매장 이름)
  const venue = useQuery({
    queryKey: ['venues', 'detail', id, signedIn],
    queryFn: () => getVenue(id),
    enabled: Number.isInteger(id),
  });

  if (ready && !signedIn) {
    return (
      <View style={styles.screen}>
        <BackHeader title="리뷰 쓰기" />
        <IconMessage
          icon="edit-3"
          message="로그인하면 리뷰를 남길 수 있어요."
          action={{ label: '로그인 · 회원가입', onPress: () => openLogin(`/review/${id}`) }}
        />
      </View>
    );
  }
  if (options.data && reviews.data) {
    return (
      <ReviewForm
        venueId={id}
        venueName={venue.data?.name ?? reviews.data.myReview?.venueName}
        options={options.data}
        myReview={reviews.data.myReview}
      />
    );
  }
  return (
    <View style={styles.screen}>
      <BackHeader title="리뷰 쓰기" />
      {options.isError || reviews.isError ? (
        <ErrorView
          message="리뷰 화면을 불러오지 못했어요."
          onRetry={() => void Promise.all([options.refetch(), reviews.refetch()])}
        />
      ) : (
        <LoadingView />
      )}
    </View>
  );
}

type FormProps = { venueId: number; venueName: string | undefined; options: ReviewOptions; myReview: MyReview | null };

function ReviewForm({ venueId, venueName, options, myReview }: FormProps) {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<ReviewInput>(() => reviewDraft(myReview));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const pickTag = (tag: string) => {
    const tags = toggleTag(draft.tags, tag, options.maxTags);
    if (!tags) return setMessage(`태그는 ${options.maxTags}개까지 고를 수 있어요.`);
    setMessage('');
    setDraft({ ...draft, tags });
  };

  // 별점 · 태그 · 내 리뷰 목록이 모두 ['venues'] 아래에 있다
  const done = async () => {
    await queryClient.invalidateQueries({ queryKey: ['venues'] });
    router.back();
  };

  const submit = async () => {
    setBusy(true);
    setMessage('');
    try {
      await writeReview(venueId, draft);
      await done();
    } catch {
      setMessage('저장하지 못했어요. 다시 시도해 주세요.');
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!(await confirm('리뷰를 지울까요?', '지운 리뷰는 되돌릴 수 없어요.', '지우기'))) return;
    setBusy(true);
    try {
      await deleteReview(venueId);
      await done();
    } catch {
      setMessage('지우지 못했어요. 다시 시도해 주세요.');
      setBusy(false);
    }
  };

  const ready = canSubmitReview(draft);
  return (
    <View style={styles.screen}>
      <BackHeader title={myReview ? '리뷰 고치기' : '리뷰 쓰기'} />
      <ScrollView contentContainerStyle={styles.content}>
        {!!venueName && <Text style={styles.venue}>{venueName}</Text>}

        <Section title="별점" required>
          <View style={styles.stars}>
            {STARS.map((star) => (
              <Touchable
                key={star}
                label={`별점 ${star}점`}
                selected={draft.rating === star}
                onPress={() => setDraft({ ...draft, rating: star })}
                style={styles.star}>
                <Text style={[styles.starText, star <= draft.rating && styles.starOn]}>★</Text>
              </Touchable>
            ))}
            {draft.rating > 0 && <Text style={styles.score}>{draft.rating}점</Text>}
          </View>
        </Section>

        <Section title="이런 점이 좋았어요" required hint={`${draft.tags.length} / ${options.maxTags}`}>
          {options.tagGroups.map((group) => (
            <View key={group.value} style={styles.group}>
              <Text style={styles.groupLabel}>{group.label}</Text>
              <View style={styles.chips}>
                {group.tags.map((tag) => (
                  <Chip
                    key={tag.value}
                    label={tag.label}
                    selected={draft.tags.includes(tag.value)}
                    onPress={() => pickTag(tag.value)}
                  />
                ))}
              </View>
            </View>
          ))}
        </Section>

        {options.questions.map((question) => (
          <Section key={question.value} title={question.label}>
            <View style={styles.chips}>
              {question.answers.map((answer) => (
                <Chip
                  key={answer.value}
                  label={answer.label}
                  selected={draft[QUESTION_FIELDS[question.value]] === answer.value}
                  onPress={() => setDraft(toggleAnswer(draft, question.value, answer.value))}
                />
              ))}
            </View>
          </Section>
        ))}

        {myReview && (
          <Touchable label="리뷰 지우기" disabled={busy} onPress={remove} style={styles.delete}>
            <Feather name="trash-2" size={15} color={colors.muted} />
            <Text style={styles.deleteText}>리뷰 지우기</Text>
          </Touchable>
        )}
      </ScrollView>

      <View style={[styles.bottom, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        {!!message && (
          <Text accessibilityRole="alert" style={styles.message}>
            {message}
          </Text>
        )}
        <Touchable
          label={myReview ? '고친 리뷰 저장' : '리뷰 올리기'}
          disabled={!ready || busy}
          onPress={submit}
          style={[styles.submit, (!ready || busy) && styles.submitOff]}>
          <Text style={styles.submitText}>{myReview ? '저장' : '리뷰 올리기'}</Text>
        </Touchable>
      </View>
    </View>
  );
}

function Section({
  title,
  required,
  hint,
  children,
}: {
  title: string;
  required?: boolean;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>
          {title}
          {!required && <Text style={styles.optional}> (선택)</Text>}
        </Text>
        {hint && <Text style={styles.hint}>{hint}</Text>}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: screenPadding, paddingBottom: 32 },
  venue: { marginTop: 4, fontSize: 14, color: colors.muted },
  section: { marginTop: 24 },
  sectionHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 10 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: colors.ink },
  optional: { fontSize: 13, fontWeight: '400', color: colors.muted },
  hint: { fontSize: 13, color: colors.muted },
  stars: { flexDirection: 'row', alignItems: 'center' },
  star: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  starText: { fontSize: 34, color: colors.line },
  starOn: { color: colors.ink },
  score: { marginLeft: 10, fontSize: 15, fontWeight: '700', color: colors.ink },
  group: { marginBottom: 14 },
  groupLabel: { marginBottom: 8, fontSize: 13, color: colors.muted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  delete: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', minHeight: 44, marginTop: 28 },
  deleteText: { fontSize: 14, color: colors.muted, textDecorationLine: 'underline' },
  bottom: {
    paddingHorizontal: screenPadding,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    backgroundColor: colors.background,
  },
  message: { marginBottom: 8, fontSize: 13, color: colors.danger },
  submit: { minHeight: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent },
  submitOff: { opacity: 0.35 },
  submitText: { fontSize: 16, fontWeight: '700', color: colors.onAccent },
});
