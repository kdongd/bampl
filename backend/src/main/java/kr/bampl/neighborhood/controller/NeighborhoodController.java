package kr.bampl.neighborhood.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import kr.bampl.neighborhood.dto.NeighborhoodResponse;
import kr.bampl.neighborhood.service.NeighborhoodService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "동네", description = "매장 필터용 동네 목록")
@RestController
@RequestMapping("/api/neighborhoods")
@RequiredArgsConstructor
public class NeighborhoodController {

    private final NeighborhoodService neighborhoodService;

    @Operation(summary = "동네 목록", description = "필터 칩에 보일 순서대로 준다. '그 외 서울'은 맨 뒤.")
    @GetMapping
    public List<NeighborhoodResponse> getNeighborhoods() {
        return neighborhoodService.getNeighborhoods();
    }
}
