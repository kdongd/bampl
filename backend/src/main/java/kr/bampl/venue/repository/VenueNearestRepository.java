package kr.bampl.venue.repository;

import java.util.List;
import kr.bampl.venue.entity.Venue;
import org.springframework.data.jpa.domain.Specification;

/**
 * 가까운 순 검색. 거리는 DB에서 계산해 정렬 · 다음 페이지 · 응답에 같은 값을 쓴다.
 */
public interface VenueNearestRepository {

    /**
     * 조건에 맞고 위치가 있는 매장을 가까운 순(거리가 같으면 번호 순)으로 limit개.
     *
     * @param after 이 매장 다음부터 (첫 페이지면 null)
     */
    List<VenueDistance> findNearest(Specification<Venue> spec, double latitude, double longitude,
                                    NearestCursor after, int limit);
}
