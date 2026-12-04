package kr.bampl.venue.dto;

import kr.bampl.venue.entity.OpenState;
import kr.bampl.venue.entity.OpenStatus;
import kr.bampl.venue.entity.OpenTimeType;

/**
 * 카드 · 상세에 보여 줄 영업 상태.
 * 예) { status: OPEN, time: "02:00", timeType: LAST_ORDER } → "영업 중 · 02:00 주문 마감"
 */
public record OpenStatusResponse(OpenState status, String time, OpenTimeType timeType) {

    public static OpenStatusResponse from(OpenStatus openStatus) {
        String time = openStatus.time() == null ? null : "%02d:%02d".formatted(
                openStatus.time().getHour(), openStatus.time().getMinute());
        return new OpenStatusResponse(openStatus.state(), time, openStatus.timeType());
    }
}
