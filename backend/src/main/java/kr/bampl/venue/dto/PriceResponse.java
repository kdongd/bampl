package kr.bampl.venue.dto;

import kr.bampl.venue.entity.PriceType;
import kr.bampl.venue.entity.VenuePrice;

public record PriceResponse(
        String item,
        String unit,
        PriceType type,
        Integer minWon,
        Integer maxWon
) {

    public static PriceResponse from(VenuePrice price) {
        return new PriceResponse(price.getItem(), price.getUnit(), price.getType(),
                price.getMinWon(), price.getMaxWon());
    }
}
