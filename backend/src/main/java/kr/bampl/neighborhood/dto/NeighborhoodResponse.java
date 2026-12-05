package kr.bampl.neighborhood.dto;

import kr.bampl.neighborhood.entity.Neighborhood;

public record NeighborhoodResponse(Long id, String name) {

    public static NeighborhoodResponse from(Neighborhood neighborhood) {
        return new NeighborhoodResponse(neighborhood.getId(), neighborhood.getName());
    }
}
