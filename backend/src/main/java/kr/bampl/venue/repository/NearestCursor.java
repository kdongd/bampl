package kr.bampl.venue.repository;

/**
 * 가까운 순 목록에서 "마지막으로 본 매장". 거리가 같으면 매장 번호로 순서를 정한다.
 * 화면에는 "420_15"처럼 글자로 주고받는다.
 */
public record NearestCursor(long distanceMeters, long venueId) {

    public String encode() {
        return distanceMeters + "_" + venueId;
    }

    /** @throws IllegalArgumentException 모양이 맞지 않을 때 */
    public static NearestCursor decode(String text) {
        String[] parts = text.split("_");
        if (parts.length != 2) {
            throw new IllegalArgumentException(text);
        }
        return new NearestCursor(Long.parseLong(parts[0]), Long.parseLong(parts[1]));
    }
}
