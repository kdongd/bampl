package kr.bampl.review.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import kr.bampl.global.security.CurrentUser;
import kr.bampl.global.security.OptionalUser;
import kr.bampl.review.dto.MyReviewResponse;
import kr.bampl.review.dto.ReviewOptionsResponse;
import kr.bampl.review.dto.ReviewRequest;
import kr.bampl.review.dto.VenueReviewsResponse;
import kr.bampl.review.service.ReviewService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "리뷰", description = "별점 · 태그 리뷰")
@RestController
@RequiredArgsConstructor
public class ReviewController {

    private final ReviewService reviewService;

    @Operation(summary = "리뷰 선택지", description = "태그 묶음 · 선택 질문과 화면 글자")
    @GetMapping("/api/review-options")
    public ReviewOptionsResponse getOptions() {
        return reviewService.getOptions();
    }

    @Operation(summary = "매장 리뷰 요약", description = "별점 · 태그별 사람 수(매장 특징 표시) · 질문 답 요약. 로그인했으면 내 리뷰도.")
    @GetMapping("/api/venues/{venueId}/reviews")
    public VenueReviewsResponse getVenueReviews(@PathVariable Long venueId, @OptionalUser Long userId) {
        return reviewService.getVenueReviews(venueId, userId);
    }

    @Operation(summary = "리뷰 쓰기 · 고치기", description = "매장마다 한 개. 이미 썼으면 고친다.")
    @PutMapping("/api/venues/{venueId}/review")
    public MyReviewResponse write(@CurrentUser Long userId, @PathVariable Long venueId,
                                  @Valid @RequestBody ReviewRequest request) {
        return reviewService.write(userId, venueId, request);
    }

    @Operation(summary = "리뷰 지우기")
    @DeleteMapping("/api/venues/{venueId}/review")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@CurrentUser Long userId, @PathVariable Long venueId) {
        reviewService.delete(userId, venueId);
    }

    @Operation(summary = "내 리뷰", description = "최근에 쓰거나 고친 순")
    @GetMapping("/api/me/reviews")
    public List<MyReviewResponse> getMyReviews(@CurrentUser Long userId) {
        return reviewService.getMyReviews(userId);
    }
}
