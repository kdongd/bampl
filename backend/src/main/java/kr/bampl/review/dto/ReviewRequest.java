package kr.bampl.review.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.Set;
import kr.bampl.review.entity.Review;
import kr.bampl.review.entity.ReviewQuestion.Companion;
import kr.bampl.review.entity.ReviewQuestion.Purpose;
import kr.bampl.review.entity.ReviewQuestion.Reservation;
import kr.bampl.review.entity.ReviewQuestion.WaitTime;
import kr.bampl.review.entity.ReviewTag;

/**
 * 리뷰 쓰기 · 고치기. 별점과 태그 1~5개는 꼭, 질문 답은 안 골라도 된다 (null).
 */
public record ReviewRequest(
        @NotNull @Min(1) @Max(5) Integer rating,
        @NotEmpty @Size(max = Review.MAX_TAGS) Set<@NotNull ReviewTag> tags,
        WaitTime waitTime,
        Companion companion,
        Purpose purpose,
        Reservation reservation
) {
}
