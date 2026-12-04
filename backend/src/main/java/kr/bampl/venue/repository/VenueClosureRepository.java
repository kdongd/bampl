package kr.bampl.venue.repository;

import java.time.LocalDate;
import java.util.List;
import kr.bampl.venue.entity.VenueClosure;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface VenueClosureRepository extends JpaRepository<VenueClosure, Long> {

    /** 기간 안의 휴무 날짜만 날짜순으로 가져온다. */
    @Query("""
            select c.businessDate from VenueClosure c
            where c.venue.id = :venueId and c.businessDate between :from and :to
            order by c.businessDate
            """)
    List<LocalDate> findClosedDates(Long venueId, LocalDate from, LocalDate to);
}
