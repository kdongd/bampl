import type { MyReview, ReviewInput, ReviewQuestion } from '@/api/venues';

/** 질문 이름과 리뷰 칸 이름 */
export const QUESTION_FIELDS = {
  WAIT_TIME: 'waitTime',
  COMPANION: 'companion',
  PURPOSE: 'purpose',
  RESERVATION: 'reservation',
} as const satisfies Record<ReviewQuestion, keyof ReviewInput>;

/** 빈 리뷰, 또는 내가 쓴 리뷰를 고치려고 채운 것 */
export function reviewDraft(review: MyReview | null | undefined): ReviewInput {
  return {
    rating: review?.rating ?? 0,
    tags: review?.tags ?? [],
    waitTime: review?.waitTime ?? null,
    companion: review?.companion ?? null,
    purpose: review?.purpose ?? null,
    reservation: review?.reservation ?? null,
  };
}

/** 태그 누르기: 고른 건 빼고, 아니면 넣는다. 이미 max개면 그대로 (false) */
export function toggleTag(tags: string[], tag: string, max: number): string[] | false {
  if (tags.includes(tag)) return tags.filter((t) => t !== tag);
  if (tags.length >= max) return false;
  return [...tags, tag];
}

/** 질문 답 누르기: 같은 답을 다시 누르면 풀린다 */
export function toggleAnswer(draft: ReviewInput, question: ReviewQuestion, answer: string): ReviewInput {
  const field = QUESTION_FIELDS[question];
  return { ...draft, [field]: draft[field] === answer ? null : answer };
}

export const canSubmitReview = (draft: ReviewInput) => draft.rating >= 1 && draft.tags.length > 0;
