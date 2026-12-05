package kr.bampl.venue.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.PositiveOrZero;
import java.util.Objects;
import java.util.stream.Stream;
import kr.bampl.venue.entity.VenueCategory;

/**
 * 매장 목록 검색 조건. 보낸 조건만 적용하고, 비어 있는 조건은 무시한다.
 */
public record VenueSearchCondition(
        @Schema(description = "동네 번호 (GET /api/neighborhoods)", example = "1")
        Long neighborhoodId,

        @Schema(description = "업종")
        VenueCategory category,

        @Schema(description = "분위기", example = "조용한")
        String mood,

        @Schema(description = "매장 이름 검색어", example = "밤플")
        String keyword,

        @Schema(description = "예산을 비교할 가격 단위", example = "1잔")
        String priceUnit,

        @Schema(description = "예산(원). 최소 가격이 이 값 이하인 매장", example = "20000")
        @PositiveOrZero
        Integer budget,

        @Schema(description = "true면 지금 영업 중인 매장만")
        Boolean openNow,

        @Schema(description = "true면 최근 등록한 매장부터 (내 위치를 보내면 무시하고 가까운 순)")
        Boolean newest,

        @Schema(description = "내 위치: 위도. 경도와 함께 보내면 가까운 순", example = "37.5445")
        @DecimalMin("-90") @DecimalMax("90")
        Double latitude,

        @Schema(description = "내 위치: 경도", example = "127.0557")
        @DecimalMin("-180") @DecimalMax("180")
        Double longitude,

        @Schema(description = "지도 범위: 남쪽 위도")
        Double south,

        @Schema(description = "지도 범위: 북쪽 위도")
        Double north,

        @Schema(description = "지도 범위: 서쪽 경도")
        Double west,

        @Schema(description = "지도 범위: 동쪽 경도")
        Double east
) {

    /** 지도 범위 네 값 중 하나라도 보냈는지 */
    public boolean hasBounds() {
        return Stream.of(south, north, west, east).anyMatch(Objects::nonNull);
    }

    @Schema(hidden = true)
    @AssertTrue(message = "지도 범위는 south, north, west, east를 모두 보내야 합니다.")
    public boolean isBoundsComplete() {
        return !hasBounds() || Stream.of(south, north, west, east).allMatch(Objects::nonNull);
    }

    /** 내 위치를 보냈는지 — 보냈으면 가까운 순 */
    public boolean hasLocation() {
        return latitude != null && longitude != null;
    }

    @Schema(hidden = true)
    @AssertTrue(message = "내 위치는 latitude, longitude를 함께 보내야 합니다.")
    public boolean isLocationComplete() {
        return (latitude == null) == (longitude == null);
    }

    public boolean onlyOpenNow() {
        return Boolean.TRUE.equals(openNow);
    }
}
