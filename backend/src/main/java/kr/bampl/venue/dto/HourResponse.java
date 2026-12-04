package kr.bampl.venue.dto;

import java.time.format.TextStyle;
import java.util.Locale;
import kr.bampl.venue.entity.VenueHour;

/**
 * 화면에 바로 쓸 수 있는 영업시간.
 * 예) 금 20:00 ~ 토 03:00 → day "금", opens "20:00", closes "03:00", nextDay true
 */
public record HourResponse(
        String day,
        String opens,
        String closes,
        boolean nextDay,
        String lastOrder,
        String lastEntry
) {

    private static final int MINUTES_PER_DAY = 24 * 60;

    public static HourResponse from(VenueHour hour) {
        return new HourResponse(
                hour.getDayOfWeek().getDisplayName(TextStyle.SHORT, Locale.KOREAN),
                toClock(hour.getOpensMinute()),
                toClock(hour.getClosesMinute()),
                hour.endsNextDay(),
                toClock(hour.getLastOrderMinute()),
                toClock(hour.getLastEntryMinute()));
    }

    /** 1620분 → "03:00" (자정을 넘긴 시간은 다음 날 시각으로) */
    private static String toClock(Integer minute) {
        if (minute == null) {
            return null;
        }
        int minuteOfDay = minute % MINUTES_PER_DAY;
        return "%02d:%02d".formatted(minuteOfDay / 60, minuteOfDay % 60);
    }
}
