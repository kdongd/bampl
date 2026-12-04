package kr.bampl.venue.entity;

/** 지금 영업 상태 */
public enum OpenState {
    /** 지금 영업시간 안 */
    OPEN,
    /** 오늘 열기 전 */
    BEFORE_OPEN,
    /** 오늘 영업 끝 */
    CLOSED,
    /** 정기 휴무(그 요일 영업시간 없음) · 임시 휴무 */
    DAY_OFF
}
