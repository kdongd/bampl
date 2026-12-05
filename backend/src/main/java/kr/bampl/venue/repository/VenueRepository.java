package kr.bampl.venue.repository;

import java.util.Optional;
import kr.bampl.venue.entity.Venue;
import kr.bampl.venue.entity.VenueStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface VenueRepository extends JpaRepository<Venue, Long>, JpaSpecificationExecutor<Venue>,
        VenueNearestRepository {

    Optional<Venue> findByIdAndStatus(Long id, VenueStatus status);
}
