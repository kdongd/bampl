package kr.bampl.review.repository;

import java.util.List;
import java.util.Optional;
import kr.bampl.review.entity.Review;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReviewRepository extends JpaRepository<Review, Long> {

    Optional<Review> findByUserIdAndVenueId(Long userId, Long venueId);

    /** 내 리뷰, 최근 고친 순 */
    @EntityGraph(attributePaths = "venue")
    List<Review> findAllByUserIdOrderByUpdatedAtDesc(Long userId);

    long countByUserId(Long userId);
}
