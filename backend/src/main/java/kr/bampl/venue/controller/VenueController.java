package kr.bampl.venue.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import kr.bampl.venue.dto.VenueDetailResponse;
import kr.bampl.venue.service.VenueService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "매장", description = "손님용 매장 조회")
@RestController
@RequestMapping("/api/venues")
@RequiredArgsConstructor
public class VenueController {

    private final VenueService venueService;

    @Operation(summary = "매장 상세", description = "가격, 영업시간, 앞으로 2주 휴무일을 함께 준다.")
    @GetMapping("/{venueId}")
    public VenueDetailResponse getVenue(@PathVariable Long venueId) {
        return venueService.getVenue(venueId);
    }
}
