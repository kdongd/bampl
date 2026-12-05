package kr.bampl.event.dto;

import kr.bampl.event.entity.Event;
import kr.bampl.neighborhood.dto.NeighborhoodResponse;
import kr.bampl.venue.entity.Venue;

/**
 * 행사 장소.
 *
 * @param venueId 밤플 매장이면 매장 번호 (매장 상세로 이동), 밤플에 없는 곳이면 null
 */
public record EventPlaceResponse(Long venueId, String name, String address, NeighborhoodResponse neighborhood) {

    public static EventPlaceResponse from(Event event) {
        Venue venue = event.getVenue();
        return new EventPlaceResponse(
                venue == null ? null : venue.getId(),
                event.getPlaceDisplayName(),
                event.getPlaceDisplayAddress(),
                NeighborhoodResponse.from(event.getNeighborhood()));
    }
}
