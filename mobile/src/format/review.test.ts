import { canSubmitReview, reviewDraft, toggleAnswer, toggleTag } from './review';

describe('리뷰 쓰기', () => {
  it('안 쓴 리뷰는 빈 칸으로 시작한다', () => {
    expect(reviewDraft(null)).toEqual({
      rating: 0,
      tags: [],
      waitTime: null,
      companion: null,
      purpose: null,
      reservation: null,
    });
  });

  it('쓴 리뷰는 그 내용으로 채운다', () => {
    const draft = reviewDraft({
      venueId: 1,
      venueName: '클럽',
      rating: 4,
      tags: ['KIND'],
      waitTime: 'NONE',
      companion: null,
      purpose: 'DATE',
      reservation: null,
      updatedAt: '2026-12-05T00:00:00Z',
    });
    expect(draft).toMatchObject({ rating: 4, tags: ['KIND'], waitTime: 'NONE', purpose: 'DATE' });
  });

  it('태그는 max개까지 고르고, 다시 누르면 빠진다', () => {
    expect(toggleTag(['A'], 'B', 2)).toEqual(['A', 'B']);
    expect(toggleTag(['A', 'B'], 'C', 2)).toBe(false);
    expect(toggleTag(['A', 'B'], 'A', 2)).toEqual(['B']);
  });

  it('같은 답을 다시 누르면 풀린다', () => {
    const picked = toggleAnswer(reviewDraft(null), 'COMPANION', 'FRIEND');
    expect(picked.companion).toBe('FRIEND');
    expect(toggleAnswer(picked, 'COMPANION', 'FRIEND').companion).toBeNull();
    expect(toggleAnswer(picked, 'COMPANION', 'ALONE').companion).toBe('ALONE');
  });

  it('별점과 태그가 있어야 올릴 수 있다', () => {
    expect(canSubmitReview({ ...reviewDraft(null), rating: 5 })).toBe(false);
    expect(canSubmitReview({ ...reviewDraft(null), tags: ['KIND'] })).toBe(false);
    expect(canSubmitReview({ ...reviewDraft(null), rating: 5, tags: ['KIND'] })).toBe(true);
  });
});
