package kr.bampl.venue.dto;

import java.time.LocalDate;
import java.util.List;
import kr.bampl.venue.entity.Venue;
import kr.bampl.venue.entity.VenueCategory;

public record VenueDetailResponse(
        Long id,
        String name,
        VenueCategory category,
        String categoryLabel,
        String region,
        String address,
        Double latitude,
        Double longitude,
        String bookingUrl,
        String contactUrl,
        List<String> moods,
        List<PriceResponse> prices,
        List<HourResponse> hours,
        List<LocalDate> closedDates
) {

    public static VenueDetailResponse of(Venue venue, List<LocalDate> closedDates) {
        return new VenueDetailResponse(
                venue.getId(),
                venue.getName(),
                venue.getCategory(),
                venue.getCategory().getLabel(),
                venue.getRegion(),
                venue.getAddress(),
                venue.getLatitude(),
                venue.getLongitude(),
                venue.getBookingUrl(),
                venue.getContactUrl(),
                List.copyOf(venue.getMoods()),
                venue.getPrices().stream().map(PriceResponse::from).toList(),
                venue.getHours().stream().map(HourResponse::from).toList(),
                closedDates);
    }
}
