package kr.bampl.event.entity;

import kr.bampl.global.i18n.Language;
import lombok.Getter;
import lombok.RequiredArgsConstructor;

/** 행사 종류. DB에는 영문 이름, 화면에는 요청 언어에 맞춘 이름(한국어 · 영어) */
@Getter
@RequiredArgsConstructor
public enum EventCategory {

    PARTY_DJ("파티 · DJ", "Party · DJ"),
    ROTATION_DATING("로테이션 소개팅", "Rotation dating"),
    TASTING_CLASS("시음회 · 클래스", "Tasting · Class"),
    LIVE_POPUP("라이브 · 팝업", "Live · Pop-up");

    private final String korean;
    private final String english;

    /** 요청 언어(Accept-Language)에 맞춘 이름 */
    public String getLabel() {
        return Language.pick(korean, english);
    }
}
