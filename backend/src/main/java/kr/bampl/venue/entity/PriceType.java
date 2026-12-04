package kr.bampl.venue.entity;

/**
 * 가격 표시 방식. DB에 따로 저장하지 않고 최소·최대 가격으로 판단한다.
 */
public enum PriceType {

    /** 단일 가격 (예: 15,000원) */
    FIXED,

    /** 범위 가격 (예: 15,000 ~ 20,000원) */
    RANGE,

    /** 그날그날 다른 가격 (시가) */
    VARIABLE,

    /** 무료 */
    FREE
}
