package kr.bampl.neighborhood.repository;

import java.util.Collection;
import java.util.List;
import kr.bampl.neighborhood.entity.NeighborhoodDong;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NeighborhoodDongRepository extends JpaRepository<NeighborhoodDong, Long> {

    /** 주소에서 뽑은 낱말 중 법정동 이름과 같은 것을 찾는다. */
    @EntityGraph(attributePaths = "neighborhood")
    List<NeighborhoodDong> findByDongNameIn(Collection<String> dongNames);
}
