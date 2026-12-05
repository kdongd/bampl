package kr.bampl.event.dto;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import kr.bampl.event.entity.EventCategory;

/**
 * 행사 상세.
 *
 * @param upcoming     다가오는 회차 (최대 8번, 지금 열리고 있는 회차 포함)
 * @param weekdays     반복 요일 (한 번만 열리면 빈 목록)
 * @param repeatUntil  반복이 끝나는 날 (계속이면 null)
 * @param saved        내가 저장했는지 (로그인하지 않았으면 false)
 */
public record EventDetailResponse(
        Long id,
        String title,
        EventCategory category,
        String categoryLabel,
        String posterUrl,
        String bookingUrl,
        EventPlaceResponse place,
        List<Session> upcoming,
        List<DayOfWeek> weekdays,
        LocalDate repeatUntil,
        boolean saved
) {

    public record Session(OffsetDateTime startsAt, OffsetDateTime endsAt) {
    }
}
