package kr.bampl.neighborhood.service;

import java.util.List;
import kr.bampl.neighborhood.dto.NeighborhoodResponse;
import kr.bampl.neighborhood.repository.NeighborhoodRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class NeighborhoodService {

    private final NeighborhoodRepository neighborhoodRepository;

    /** 필터 칩 순서대로. '그 외 서울'은 맨 뒤. */
    public List<NeighborhoodResponse> getNeighborhoods() {
        return neighborhoodRepository.findAllByOrderByDisplayOrderAscIdAsc().stream()
                .map(NeighborhoodResponse::from)
                .toList();
    }
}
