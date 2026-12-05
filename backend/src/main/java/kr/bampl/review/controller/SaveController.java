package kr.bampl.review.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import kr.bampl.global.security.CurrentUser;
import kr.bampl.review.service.SaveService;
import kr.bampl.venue.dto.VenueSummaryResponse;
import kr.bampl.venue.service.VenueService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "세이브", description = "가고 싶은 매장 저장")
@RestController
@RequiredArgsConstructor
public class SaveController {

    private final SaveService saveService;
    private final VenueService venueService;

    @Operation(summary = "세이브", description = "이미 세이브했어도 같은 결과")
    @PutMapping("/api/venues/{venueId}/save")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void save(@CurrentUser Long userId, @PathVariable Long venueId) {
        saveService.save(userId, venueId);
    }

    @Operation(summary = "세이브 취소", description = "세이브하지 않았어도 같은 결과")
    @DeleteMapping("/api/venues/{venueId}/save")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unsave(@CurrentUser Long userId, @PathVariable Long venueId) {
        saveService.unsave(userId, venueId);
    }

    @Operation(summary = "내 세이브", description = "최근에 세이브한 순")
    @GetMapping("/api/me/saves")
    public List<VenueSummaryResponse> getMySaves(@CurrentUser Long userId) {
        return venueService.getSavedVenues(userId);
    }
}
