package kr.bampl.venue.dto;

import java.util.List;
import java.util.Optional;
import kr.bampl.global.storage.StorageUrls;
import kr.bampl.neighborhood.dto.NeighborhoodResponse;
import kr.bampl.review.dto.RatingResponse;
import kr.bampl.venue.entity.OpenStatus;
import kr.bampl.venue.entity.Venue;
import kr.bampl.venue.entity.VenueCategory;
import kr.bampl.venue.entity.VenuePhoto;

/**
 * 목록 카드에 보여 줄 매장 정보. 영업시간 · 휴무일은 상세에서 본다.
 *
 * @param thumbnailUrl   대표 사진 (사진이 없으면 null)
 * @param openStatus     지금 영업 상태 (영업시간 미등록이면 null)
 * @param distanceMeters 내 위치에서 거리 (내 위치를 보냈을 때만)
 * @param rating         별점 · 리뷰 수
 * @param saved          내가 세이브했는지 (로그인하지 않았으면 false)
 */
public record VenueSummaryResponse(
        Long id,
        String name,
        VenueCategory category,
        String categoryLabel,
        NeighborhoodResponse neighborhood,
        Double latitude,
        Double longitude,
        List<String> moods,
        List<PriceResponse> prices,
        String thumbnailUrl,
        OpenStatusResponse openStatus,
        Long distanceMeters,
        RatingResponse rating,
        boolean saved
) {

    public static VenueSummaryResponse of(Venue venue, Optional<OpenStatus> openStatus, Long distanceMeters,
                                          RatingResponse rating, boolean saved, StorageUrls storageUrls) {
        return new VenueSummaryResponse(
                venue.getId(),
                venue.getName(),
                venue.getCategory(),
                venue.getCategory().getLabel(),
                NeighborhoodResponse.from(venue.getNeighborhood()),
                venue.getLatitude(),
                venue.getLongitude(),
                List.copyOf(venue.getMoods()),
                venue.getPrices().stream().map(price -> PriceResponse.from(price, storageUrls)).toList(),
                venue.getThumbnail().map(VenuePhoto::getStorageKey).map(storageUrls::toUrl).orElse(null),
                openStatus.map(OpenStatusResponse::from).orElse(null),
                distanceMeters,
                rating,
                saved);
    }
}
