package kr.bampl.venue.dto;

/**
 * 이달의 밤플 한 자리.
 *
 * @param rank          순위 (1부터)
 * @param monthlySaves  이번 달 받은 세이브 수
 */
public record HotPlaceResponse(int rank, long monthlySaves, VenueSummaryResponse venue) {
}
