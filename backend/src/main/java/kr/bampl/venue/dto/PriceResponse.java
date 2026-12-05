package kr.bampl.venue.dto;

import kr.bampl.global.storage.StorageUrls;
import kr.bampl.venue.entity.PriceType;
import kr.bampl.venue.entity.VenuePrice;

public record PriceResponse(
        String item,
        String unit,
        PriceType type,
        Integer minWon,
        Integer maxWon,
        String photoUrl
) {

    /** photoUrl: 대표 메뉴 사진 (없으면 null) */
    public static PriceResponse from(VenuePrice price, StorageUrls storageUrls) {
        return new PriceResponse(price.getItem(), price.getUnit(), price.getType(),
                price.getMinWon(), price.getMaxWon(),
                price.getPhotoKey() == null ? null : storageUrls.toUrl(price.getPhotoKey()));
    }
}
