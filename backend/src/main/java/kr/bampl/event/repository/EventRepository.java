package kr.bampl.event.repository;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import kr.bampl.event.entity.Event;
import kr.bampl.event.entity.EventCategory;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EventRepository extends JpaRepository<Event, Long> {

    /**
     * 날짜 범위에 회차가 있을 수 있는 공개 행사.
     * 한 번만 열리는 행사는 범위 안에 시작하는 것, 반복 행사는 범위 전에 시작했고 아직 끝나지 않은 것까지.
     * 정확한 회차는 EventSchedule이 펼쳐서 고른다.
     */
    @EntityGraph(attributePaths = {"venue", "neighborhood"})
    @Query("""
            select e from Event e left join e.venue v
            where e.status = kr.bampl.event.entity.EventStatus.PUBLISHED
              and (v.id is null or v.status = kr.bampl.venue.entity.VenueStatus.PUBLISHED)
              and e.startsAt < :toExclusive
              and (e.startsAt >= :fromInclusive
                   or (size(e.weekdays) > 0 and (e.repeatUntil is null or e.repeatUntil >= :fromDate)))
              and (:category is null or e.category = :category)
              and (:neighborhoodId is null or e.neighborhood.id = :neighborhoodId)
            """)
    List<Event> findCandidates(
            @Param("fromInclusive") Instant fromInclusive,
            @Param("toExclusive") Instant toExclusive,
            @Param("fromDate") LocalDate fromDate,
            @Param("category") EventCategory category,
            @Param("neighborhoodId") Long neighborhoodId);
}
