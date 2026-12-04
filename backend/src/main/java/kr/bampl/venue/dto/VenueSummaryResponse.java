package kr.bampl.venue.dto;

import java.util.List;
import kr.bampl.venue.entity.Venue;
import kr.bampl.venue.entity.VenueCategory;

/**
 * 목록 카드에 보여 줄 매장 정보. 영업시간·휴무일은 상세에서 본다.
 */
public record VenueSummaryResponse(
        Long id,
        String name,
        VenueCategory category,
        String categoryLabel,
        String region,
        Double latitude,
        Double longitude,
        List<String> moods,
        List<PriceResponse> prices
) {

    public static VenueSummaryResponse from(Venue venue) {
        return new VenueSummaryResponse(
                venue.getId(),
                venue.getName(),
                venue.getCategory(),
                venue.getCategory().getLabel(),
                venue.getRegion(),
                venue.getLatitude(),
                venue.getLongitude(),
                List.copyOf(venue.getMoods()),
                venue.getPrices().stream().map(PriceResponse::from).toList());
    }
}
