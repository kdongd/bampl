package kr.bampl.neighborhood.repository;

import java.util.List;
import java.util.Optional;
import kr.bampl.neighborhood.entity.Neighborhood;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NeighborhoodRepository extends JpaRepository<Neighborhood, Long> {

    List<Neighborhood> findAllByOrderByDisplayOrderAscIdAsc();

    Optional<Neighborhood> findByName(String name);
}
