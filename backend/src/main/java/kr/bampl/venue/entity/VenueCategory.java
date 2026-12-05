package kr.bampl.venue.entity;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

/**
 * 매장 업종. DB에는 영문 이름, 화면에는 한글 이름을 쓴다.
 */
@Getter
@RequiredArgsConstructor
public enum VenueCategory {

    BAR("칵테일바"),
    LOUNGE_BAR("라운지바"),
    CLUB("클럽"),
    SOLO_BAR("혼술바");

    private final String label;
}
