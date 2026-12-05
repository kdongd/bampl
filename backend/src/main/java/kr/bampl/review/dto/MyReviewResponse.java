package kr.bampl.review.dto;

import java.time.Instant;
import java.util.List;
import kr.bampl.review.entity.Review;
import kr.bampl.review.entity.ReviewQuestion.Answer;
import kr.bampl.review.entity.ReviewTag;

/** 내가 쓴 리뷰. 고칠 때 그대로 다시 채워 넣을 수 있게 값(이름)으로 준다 */
public record MyReviewResponse(
        Long venueId,
        String venueName,
        int rating,
        List<ReviewTag> tags,
        String waitTime,
        String companion,
        String purpose,
        String reservation,
        Instant updatedAt
) {

    public static MyReviewResponse from(Review review) {
        return new MyReviewResponse(
                review.getVenue().getId(),
                review.getVenue().getName(),
                review.getRating(),
                review.getTags().stream().sorted().toList(),
                name(review.getWaitTime()),
                name(review.getCompanion()),
                name(review.getPurpose()),
                name(review.getReservation()),
                review.getUpdatedAt());
    }

    private static String name(Answer answer) {
        return answer == null ? null : answer.name();
    }
}
