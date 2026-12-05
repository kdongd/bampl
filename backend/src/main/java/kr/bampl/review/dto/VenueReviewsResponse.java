package kr.bampl.review.dto;

import java.util.List;

/**
 * 매장 상세의 리뷰 요약.
 *
 * @param tags      태그별 누른 사람 수, 많은 순. feature는 매장 특징 (리뷰한 사람의 30% 이상 + 3명 이상)
 * @param questions 질문별로 가장 많이 고른 답부터
 * @param myReview  내가 쓴 리뷰 (로그인하지 않았거나 안 썼으면 null)
 */
public record VenueReviewsResponse(
        RatingResponse rating,
        List<TagCount> tags,
        List<QuestionSummary> questions,
        MyReviewResponse myReview
) {

    public record TagCount(String value, String label, int count, boolean feature) {
    }

    public record AnswerCount(String value, String label, int count) {
    }

    public record QuestionSummary(String value, String label, int answeredCount, List<AnswerCount> answers) {
    }
}
