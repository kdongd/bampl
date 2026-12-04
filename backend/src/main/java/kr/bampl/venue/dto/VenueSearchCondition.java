package kr.bampl.venue.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.PositiveOrZero;
import java.util.Objects;
import java.util.stream.Stream;
import kr.bampl.venue.entity.VenueCategory;

/**
 * 매장 목록 검색 조건. 보낸 조건만 적용하고, 비어 있는 조건은 무시한다.
 */
public record VenueSearchCondition(
        @Schema(description = "지역", example = "성수")
        String region,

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
}
