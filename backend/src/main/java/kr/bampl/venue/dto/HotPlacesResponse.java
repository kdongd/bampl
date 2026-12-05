package kr.bampl.venue.dto;

import java.util.List;

/**
 * 이달의 밤플: 서울 · 이번 달 세이브 minSaves개 이상 · 세이브 순위 1~maxRank위.
 * 기준을 넘은 매장이 없으면 places는 빈 목록.
 *
 * @param month    집계한 달 (예: "2026-12", 서울 기준)
 * @param minSaves 순위에 들려면 받아야 하는 이번 달 세이브 수
 * @param maxRank  보여 주는 순위 수
 */
public record HotPlacesResponse(String month, long minSaves, int maxRank, List<HotPlaceResponse> places) {
}
