package kr.bampl.venue.entity;

/**
 * 매장 공개 상태. 손님 화면에는 PUBLISHED만 보인다.
 */
public enum VenueStatus {

    /** 작성 중 */
    DRAFT,

    /** 공개 */
    PUBLISHED
}
