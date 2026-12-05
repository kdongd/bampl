package kr.bampl.venue.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import kr.bampl.global.security.OptionalUser;
import kr.bampl.venue.dto.HotPlacesResponse;
import kr.bampl.venue.dto.VenueListResponse;
import kr.bampl.venue.dto.VenueSearchCondition;
import kr.bampl.venue.dto.VenueDetailResponse;
import kr.bampl.venue.entity.VenueCategory;
import kr.bampl.venue.service.VenueService;
import lombok.RequiredArgsConstructor;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "매장", description = "손님용 매장 조회")
@RestController
@RequestMapping("/api/venues")
@RequiredArgsConstructor
public class VenueController {

    private final VenueService venueService;

    @Operation(summary = "매장 목록", description = "공개된 매장을 조건으로 검색한다. 내 위치(latitude · longitude)를 보내면 가까운 순, 아니면 등록 순. "
            + "다음 페이지는 응답의 nextCursor를 cursor로 그대로 보낸다.")
    @GetMapping
    public VenueListResponse getVenues(
            @Valid @ParameterObject VenueSearchCondition condition,
            @RequestParam(required = false) String cursor,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size,
            @OptionalUser Long userId) {
        return venueService.getVenues(condition, cursor, size, userId);
    }

    @Operation(summary = "이달의 밤플", description = "서울 · 이번 달(서울 기준) 세이브 100개 이상 매장을 세이브 순으로 1~5위. "
            + "category를 보내면 그 업종 안에서 순위를 매긴다. 기준을 넘은 매장이 없으면 places는 빈 목록.")
    @GetMapping("/hot-places")
    public HotPlacesResponse getHotPlaces(@RequestParam(required = false) VenueCategory category,
                                          @OptionalUser Long userId) {
        return venueService.getHotPlaces(category, userId);
    }

    @Operation(summary = "매장 상세", description = "사진 · 가격 · 영업시간 · 지금 영업 상태 · 앞으로 2주 휴무일 · 별점을 함께 준다. 로그인했으면 내 세이브 여부도.")
    @GetMapping("/{venueId}")
    public VenueDetailResponse getVenue(@PathVariable Long venueId, @OptionalUser Long userId) {
        return venueService.getVenue(venueId, userId);
    }
}
