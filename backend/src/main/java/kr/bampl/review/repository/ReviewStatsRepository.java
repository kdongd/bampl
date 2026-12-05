package kr.bampl.review.repository;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import kr.bampl.review.entity.ReviewQuestion;
import kr.bampl.review.entity.ReviewTag;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * 매장별 리뷰 집계 (리뷰 수 · 별점 합 · 태그별 · 답별 사람 수).
 * 리뷰가 동시에 들어와도 숫자가 어긋나지 않게 "count = count + 1"처럼 DB에서 한 번에 더하고 뺀다.
 */
@Repository
@RequiredArgsConstructor
public class ReviewStatsRepository {

    private final NamedParameterJdbcTemplate jdbc;

    /** 리뷰 수 · 별점 합 */
    public record Stats(long venueId, int reviewCount, int ratingSum) {
    }

    public record TagCount(ReviewTag tag, int count) {
    }

    public record AnswerCount(ReviewQuestion question, String answer, int count) {
    }

    public void addReview(long venueId, int countDelta, int ratingDelta) {
        jdbc.update("""
                INSERT INTO venue_review_stats (venue_id, review_count, rating_sum) VALUES (:venueId, :count, :rating)
                ON CONFLICT (venue_id) DO UPDATE SET review_count = venue_review_stats.review_count + :count,
                                                     rating_sum = venue_review_stats.rating_sum + :rating
                """, new MapSqlParameterSource("venueId", venueId).addValue("count", countDelta).addValue("rating", ratingDelta));
    }

    public void addTag(long venueId, ReviewTag tag, int delta) {
        jdbc.update("""
                INSERT INTO venue_tag_counts (venue_id, tag, count) VALUES (:venueId, :tag, :delta)
                ON CONFLICT (venue_id, tag) DO UPDATE SET count = venue_tag_counts.count + :delta
                """, new MapSqlParameterSource("venueId", venueId).addValue("tag", tag.name()).addValue("delta", delta));
    }

    public void addAnswer(long venueId, ReviewQuestion question, String answer, int delta) {
        jdbc.update("""
                INSERT INTO venue_answer_counts (venue_id, question, answer, count) VALUES (:venueId, :question, :answer, :delta)
                ON CONFLICT (venue_id, question, answer) DO UPDATE SET count = venue_answer_counts.count + :delta
                """, new MapSqlParameterSource("venueId", venueId).addValue("question", question.name())
                .addValue("answer", answer).addValue("delta", delta));
    }

    /** 여러 매장의 리뷰 수 · 별점 합 (목록 카드). 리뷰가 없는 매장은 빠진다 */
    public Map<Long, Stats> findStats(Collection<Long> venueIds) {
        if (venueIds.isEmpty()) {
            return Map.of();
        }
        return jdbc.query("SELECT venue_id, review_count, rating_sum FROM venue_review_stats WHERE venue_id IN (:ids)",
                        Map.of("ids", venueIds),
                        (rs, i) -> new Stats(rs.getLong(1), rs.getInt(2), rs.getInt(3)))
                .stream().collect(Collectors.toMap(Stats::venueId, Function.identity()));
    }

    /** 태그별 사람 수, 많은 순 */
    public List<TagCount> findTagCounts(long venueId) {
        return jdbc.query("SELECT tag, count FROM venue_tag_counts WHERE venue_id = :venueId AND count > 0 ORDER BY count DESC, tag",
                Map.of("venueId", venueId),
                (rs, i) -> new TagCount(ReviewTag.valueOf(rs.getString(1)), rs.getInt(2)));
    }

    /** 질문 · 답별 사람 수, 많은 순 */
    public List<AnswerCount> findAnswerCounts(long venueId) {
        return jdbc.query("SELECT question, answer, count FROM venue_answer_counts WHERE venue_id = :venueId AND count > 0 ORDER BY count DESC, answer",
                Map.of("venueId", venueId),
                (rs, i) -> new AnswerCount(ReviewQuestion.valueOf(rs.getString(1)), rs.getString(2), rs.getInt(3)));
    }
}
