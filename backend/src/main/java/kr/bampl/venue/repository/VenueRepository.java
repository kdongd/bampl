package kr.bampl.venue.repository;

import java.util.Optional;
import kr.bampl.venue.entity.Venue;
import kr.bampl.venue.entity.VenueStatus;
import org.springframework.data.jpa.repository.JpaRepository;

public interface VenueRepository extends JpaRepository<Venue, Long> {

    Optional<Venue> findByIdAndStatus(Long id, VenueStatus status);
}
