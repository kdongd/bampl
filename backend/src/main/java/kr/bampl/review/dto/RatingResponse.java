package kr.bampl.review.dto;

import kr.bampl.review.repository.ReviewStatsRepository.Stats;

/**
 * 별점. 리뷰가 5개 이상일 때만 평균을 보여 준다 (몇 명만으로 점수가 크게 흔들리지 않게).
 *
 * @param average 소수 첫째 자리까지. 리뷰가 5개 미만이면 null
 * @param count   리뷰 수
 */
public record RatingResponse(Double average, int count) {

    public static final int MIN_REVIEWS_FOR_AVERAGE = 5;

    public static final RatingResponse EMPTY = new RatingResponse(null, 0);

    public static RatingResponse from(Stats stats) {
        if (stats == null || stats.reviewCount() <= 0) {
            return EMPTY;
        }
        Double average = stats.reviewCount() < MIN_REVIEWS_FOR_AVERAGE
                ? null
                : Math.round(stats.ratingSum() * 10.0 / stats.reviewCount()) / 10.0;
        return new RatingResponse(average, stats.reviewCount());
    }
}
