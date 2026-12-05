package kr.bampl.venue.entity;

import kr.bampl.global.i18n.Language;
import lombok.Getter;
import lombok.RequiredArgsConstructor;

/**
 * 매장 업종. DB에는 영문 이름, 화면에는 요청 언어에 맞춘 이름(한국어 · 영어)을 쓴다.
 */
@Getter
@RequiredArgsConstructor
public enum VenueCategory {

    BAR("칵테일바", "Cocktail bar"),
    LOUNGE_BAR("라운지바", "Lounge bar"),
    CLUB("클럽", "Club"),
    SOLO_BAR("혼술바", "Solo bar");

    private final String korean;
    private final String english;

    /** 요청 언어(Accept-Language)에 맞춘 이름 */
    public String getLabel() {
        return Language.pick(korean, english);
    }
}
