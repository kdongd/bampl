package kr.bampl.venue.entity;

/** 영업 상태와 함께 보여 주는 시각의 종류 */
public enum OpenTimeType {
    /** 여는 시각 — 20:00 오픈 */
    OPEN,
    /** 닫는 시각 — 영업 중 · 03:00 마감 */
    CLOSE,
    /** 주문 마감 — 영업 중 · 02:00 주문 마감 */
    LAST_ORDER,
    /** 입장 마감 — 영업 중 · 02:00 입장 마감 */
    LAST_ENTRY
}
