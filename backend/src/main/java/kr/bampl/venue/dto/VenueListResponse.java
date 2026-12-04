package kr.bampl.venue.dto;

import java.util.List;

/**
 * @param nextCursor 다음 페이지를 부를 때 cursor로 보낼 값. 마지막 페이지면 null.
 */
public record VenueListResponse(List<VenueSummaryResponse> venues, Long nextCursor) {
}
