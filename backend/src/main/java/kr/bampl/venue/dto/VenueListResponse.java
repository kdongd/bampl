package kr.bampl.venue.dto;

import java.util.List;

/**
 * @param nextCursor 다음 페이지를 부를 때 cursor로 그대로 보낼 값. 마지막 페이지면 null.
 *                   정렬 방식(등록 순 · 가까운 순)마다 모양이 달라서 글자로 준다.
 */
public record VenueListResponse(List<VenueSummaryResponse> venues, String nextCursor) {
}
