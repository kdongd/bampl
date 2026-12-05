package kr.bampl.event.entity;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

/** 행사 종류. DB에는 영문 이름, 화면에는 한글 이름 */
@Getter
@RequiredArgsConstructor
public enum EventCategory {

    PARTY_DJ("파티 · DJ"),
    ROTATION_DATING("로테이션 소개팅"),
    TASTING_CLASS("시음회 · 클래스"),
    LIVE_POPUP("라이브 · 팝업");

    private final String label;
}
