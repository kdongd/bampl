package kr.bampl.venue.repository;

/** 가까운 순 검색 결과 한 줄: 매장 번호와 내 위치에서의 거리(미터, 반올림) */
public record VenueDistance(long venueId, long distanceMeters) {
}
