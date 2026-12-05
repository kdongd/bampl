package kr.bampl.venue.dto;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import kr.bampl.global.storage.StorageUrls;
import kr.bampl.neighborhood.dto.NeighborhoodResponse;
import kr.bampl.venue.entity.OpenStatus;
import kr.bampl.venue.entity.Venue;
import kr.bampl.venue.entity.VenueCategory;
import kr.bampl.venue.entity.VenuePhoto;

/**
 * @param photoUrls   사진 전체, 보여 줄 순서대로
 * @param openStatus  지금 영업 상태 (영업시간 미등록이면 null)
 * @param closedDates 오늘부터 2주 안의 휴무일
 */
public record VenueDetailResponse(
        Long id,
        String name,
        VenueCategory category,
        String categoryLabel,
        NeighborhoodResponse neighborhood,
        String address,
        Double latitude,
        Double longitude,
        String bookingUrl,
        String contactUrl,
        List<String> moods,
        List<String> photoUrls,
        List<PriceResponse> prices,
        List<HourResponse> hours,
        OpenStatusResponse openStatus,
        List<LocalDate> closedDates
) {

    public static VenueDetailResponse of(Venue venue, Optional<OpenStatus> openStatus, List<LocalDate> closedDates,
                                         StorageUrls storageUrls) {
        return new VenueDetailResponse(
                venue.getId(),
                venue.getName(),
                venue.getCategory(),
                venue.getCategory().getLabel(),
                NeighborhoodResponse.from(venue.getNeighborhood()),
                venue.getAddress(),
                venue.getLatitude(),
                venue.getLongitude(),
                venue.getBookingUrl(),
                venue.getContactUrl(),
                List.copyOf(venue.getMoods()),
                venue.getPhotos().stream().map(VenuePhoto::getStorageKey).map(storageUrls::toUrl).toList(),
                venue.getPrices().stream().map(PriceResponse::from).toList(),
                venue.getHours().stream().map(HourResponse::from).toList(),
                openStatus.map(OpenStatusResponse::from).orElse(null),
                closedDates);
    }
}
