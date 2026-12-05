package kr.bampl.review.service;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import kr.bampl.global.exception.BusinessException;
import kr.bampl.global.exception.ErrorCode;
import kr.bampl.review.dto.MyReviewResponse;
import kr.bampl.review.dto.RatingResponse;
import kr.bampl.review.dto.ReviewOptionsResponse;
import kr.bampl.review.dto.ReviewRequest;
import kr.bampl.review.dto.VenueReviewsResponse;
import kr.bampl.review.dto.VenueReviewsResponse.AnswerCount;
import kr.bampl.review.dto.VenueReviewsResponse.QuestionSummary;
import kr.bampl.review.dto.VenueReviewsResponse.TagCount;
import kr.bampl.review.entity.Review;
import kr.bampl.review.entity.ReviewQuestion;
import kr.bampl.review.entity.ReviewTag;
import kr.bampl.review.repository.ReviewRepository;
import kr.bampl.review.repository.ReviewStatsRepository;
import kr.bampl.user.entity.User;
import kr.bampl.user.service.UserService;
import kr.bampl.venue.entity.Venue;
import kr.bampl.venue.entity.VenueStatus;
import kr.bampl.venue.repository.VenueRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 리뷰 쓰기 · 고치기 · 지우기와 매장별 리뷰 요약.
 * 리뷰가 바뀔 때마다 같은 트랜잭션에서 집계(리뷰 수 · 별점 합 · 태그 · 답 수)도 바꾼다.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ReviewService {

    /** 리뷰한 사람의 30% 이상 + 3명 이상이 누른 태그가 매장 특징이 된다 */
    static final int FEATURE_PERCENT = 30;
    static final int FEATURE_MIN_COUNT = 3;

    private static final ReviewOptionsResponse OPTIONS = ReviewOptionsResponse.create(Review.MAX_TAGS);

    private final ReviewRepository reviewRepository;
    private final ReviewStatsRepository statsRepository;
    private final VenueRepository venueRepository;
    private final UserService userService;

    public ReviewOptionsResponse getOptions() {
        return OPTIONS;
    }

    /** 처음이면 새로 쓰고, 이미 썼으면 고친다 */
    @Transactional
    public MyReviewResponse write(Long userId, Long venueId, ReviewRequest request) {
        User user = userService.getActiveUser(userId);
        Venue venue = publishedVenue(venueId);

        Review review = reviewRepository.findByUserIdAndVenueId(userId, venueId).orElse(null);
        if (review == null) {
            review = Review.create(user, venue);
        } else {
            count(venueId, Counted.of(review), -1);
        }
        review.update(request.rating(), Set.copyOf(request.tags()), request.waitTime(), request.companion(),
                request.purpose(), request.reservation());
        reviewRepository.saveAndFlush(review);
        count(venueId, Counted.of(review), 1);
        return MyReviewResponse.from(review);
    }

    @Transactional
    public void delete(Long userId, Long venueId) {
        Review review = reviewRepository.findByUserIdAndVenueId(userId, venueId)
                .orElseThrow(() -> new BusinessException(ErrorCode.REVIEW_NOT_FOUND));
        count(venueId, Counted.of(review), -1);
        reviewRepository.delete(review);
    }

    public List<MyReviewResponse> getMyReviews(Long userId) {
        userService.getActiveUser(userId);
        return reviewRepository.findAllByUserIdOrderByUpdatedAtDesc(userId).stream()
                .filter(review -> review.getVenue().getStatus() == VenueStatus.PUBLISHED)
                .map(MyReviewResponse::from)
                .toList();
    }

    /** 매장 상세의 리뷰 칸: 별점 · 태그 · 질문 답 요약 · 내 리뷰 */
    public VenueReviewsResponse getVenueReviews(Long venueId, Long userId) {
        publishedVenue(venueId);
        RatingResponse rating = getRatings(List.of(venueId)).getOrDefault(venueId, RatingResponse.EMPTY);

        List<TagCount> tags = statsRepository.findTagCounts(venueId).stream()
                .map(row -> new TagCount(row.tag().name(), row.tag().getLabel(), row.count(),
                        isFeature(row.count(), rating.count())))
                .toList();

        Map<ReviewQuestion, List<ReviewStatsRepository.AnswerCount>> answersByQuestion = statsRepository
                .findAnswerCounts(venueId).stream()
                .collect(Collectors.groupingBy(ReviewStatsRepository.AnswerCount::question));
        List<QuestionSummary> questions = new ArrayList<>();
        for (ReviewQuestion question : ReviewQuestion.values()) {
            List<AnswerCount> answers = answersByQuestion.getOrDefault(question, List.of()).stream()
                    .map(row -> new AnswerCount(row.answer(), answerLabel(question, row.answer()), row.count()))
                    .toList();
            if (!answers.isEmpty()) {
                int answered = answers.stream().mapToInt(AnswerCount::count).sum();
                questions.add(new QuestionSummary(question.name(), question.getLabel(), answered, answers));
            }
        }

        MyReviewResponse myReview = userId == null ? null : reviewRepository.findByUserIdAndVenueId(userId, venueId)
                .map(MyReviewResponse::from)
                .orElse(null);
        return new VenueReviewsResponse(rating, tags, questions, myReview);
    }

    /** 여러 매장의 별점 (목록 카드 · 상세). 리뷰가 없는 매장은 빠진다 */
    public Map<Long, RatingResponse> getRatings(List<Long> venueIds) {
        return statsRepository.findStats(venueIds).values().stream()
                .collect(Collectors.toMap(ReviewStatsRepository.Stats::venueId, RatingResponse::from));
    }

    static boolean isFeature(int tagCount, int reviewCount) {
        return tagCount >= FEATURE_MIN_COUNT && tagCount * 100 >= reviewCount * FEATURE_PERCENT;
    }

    private Venue publishedVenue(Long venueId) {
        return venueRepository.findByIdAndStatus(venueId, VenueStatus.PUBLISHED)
                .orElseThrow(() -> new BusinessException(ErrorCode.VENUE_NOT_FOUND));
    }

    private static String answerLabel(ReviewQuestion question, String answer) {
        return Arrays.stream(question.getAnswers())
                .filter(item -> item.name().equals(answer))
                .findFirst()
                .map(ReviewQuestion.Answer::getLabel)
                .orElse(answer);
    }

    /** 리뷰 한 개를 집계에 더하거나(1) 뺀다(-1) */
    private void count(long venueId, Counted review, int sign) {
        statsRepository.addReview(venueId, sign, sign * review.rating());
        review.tags().forEach(tag -> statsRepository.addTag(venueId, tag, sign));
        review.answers().forEach((question, answer) -> statsRepository.addAnswer(venueId, question, answer, sign));
    }

    /** 고치기 전 값을 따로 잡아 둔다 (엔티티는 고치면 바뀌므로) */
    private record Counted(int rating, Set<ReviewTag> tags, Map<ReviewQuestion, String> answers) {

        static Counted of(Review review) {
            Map<ReviewQuestion, String> answers = review.getAnswers().entrySet().stream()
                    .collect(Collectors.toMap(Map.Entry::getKey, entry -> entry.getValue().name()));
            return new Counted(review.getRating(), Set.copyOf(review.getTags()), answers);
        }
    }
}
