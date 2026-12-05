package kr.bampl.review.entity;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import kr.bampl.global.entity.BaseTimeEntity;
import kr.bampl.review.entity.ReviewQuestion.Companion;
import kr.bampl.review.entity.ReviewQuestion.Purpose;
import kr.bampl.review.entity.ReviewQuestion.Reservation;
import kr.bampl.review.entity.ReviewQuestion.WaitTime;
import kr.bampl.user.entity.User;
import kr.bampl.venue.entity.Venue;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** 리뷰: 별점 + 태그 1~5개 + 선택 질문. 회원 한 명이 매장 하나에 하나만 쓴다 (다시 쓰면 수정). */
@Entity
@Table(name = "reviews")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Review extends BaseTimeEntity {

    public static final int MAX_TAGS = 5;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "venue_id")
    private Venue venue;

    @Column(nullable = false)
    private int rating;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private WaitTime waitTime;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private Companion companion;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private Purpose purpose;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private Reservation reservation;

    @ElementCollection
    @CollectionTable(name = "review_tags", joinColumns = @JoinColumn(name = "review_id"))
    @Enumerated(EnumType.STRING)
    @Column(name = "tag", nullable = false, length = 30)
    private Set<ReviewTag> tags = EnumSet.noneOf(ReviewTag.class);

    public static Review create(User user, Venue venue) {
        Review review = new Review();
        review.user = user;
        review.venue = venue;
        return review;
    }

    public void update(int rating, Set<ReviewTag> tags, WaitTime waitTime, Companion companion,
                       Purpose purpose, Reservation reservation) {
        this.rating = rating;
        this.tags.clear();
        this.tags.addAll(tags);
        this.waitTime = waitTime;
        this.companion = companion;
        this.purpose = purpose;
        this.reservation = reservation;
    }

    /** 고른 답만 (질문 → 답). 집계에 쓴다 */
    public Map<ReviewQuestion, ReviewQuestion.Answer> getAnswers() {
        Map<ReviewQuestion, ReviewQuestion.Answer> answers = new LinkedHashMap<>();
        if (waitTime != null) answers.put(ReviewQuestion.WAIT_TIME, waitTime);
        if (companion != null) answers.put(ReviewQuestion.COMPANION, companion);
        if (purpose != null) answers.put(ReviewQuestion.PURPOSE, purpose);
        if (reservation != null) answers.put(ReviewQuestion.RESERVATION, reservation);
        return answers;
    }
}
