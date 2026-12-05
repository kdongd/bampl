package kr.bampl.event.entity;

/** 행사 상태. 손님에게는 PUBLISHED만 보인다 */
public enum EventStatus {
    /** 남의 매장에서 여는 행사 — 그 매장 사장님 확인 대기 */
    WAITING_VENUE,
    PUBLISHED,
    /** 매장이 거절 */
    REJECTED,
    CANCELED
}
