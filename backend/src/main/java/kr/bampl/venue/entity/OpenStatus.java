package kr.bampl.venue.entity;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;

/**
 * 지금 영업 상태와 그와 함께 보여 줄 시각.
 *
 * <p>규칙
 * <ul>
 *   <li>새벽 영업: 금 20:00 ~ 토 03:00 매장은 토요일 01:00에도 OPEN (금요일 영업이 이어지는 중)</li>
 *   <li>휴무일은 영업을 시작한 날 기준: 금요일이 휴무면 토요일 새벽도 쉰다</li>
 *   <li>영업 중일 때는 주문 마감 · 입장 마감 · 닫는 시각 중 아직 지나지 않은 가장 이른 시각</li>
 * </ul>
 *
 * @param time 상태와 함께 보여 줄 시각. 영업 종료 · 휴무면 null
 */
public record OpenStatus(OpenState state, LocalTime time, OpenTimeType timeType) {

    private static final int MINUTES_PER_DAY = 24 * 60;

    /**
     * @param closedDates 임시 휴무일 (어제 · 오늘이 들어 있으면 된다)
     * @return 영업시간이 하나도 등록되지 않은 매장이면 빈 값
     */
    public static Optional<OpenStatus> of(List<VenueHour> hours, Set<LocalDate> closedDates, LocalDateTime now) {
        if (hours.isEmpty()) {
            return Optional.empty();
        }
        LocalDate today = now.toLocalDate();
        LocalDate yesterday = today.minusDays(1);
        int minute = now.getHour() * 60 + now.getMinute();

        // 1. 어제 시작한 영업이 자정을 넘겨 아직 이어지는 중
        if (!closedDates.contains(yesterday)) {
            int minuteOfYesterday = minute + MINUTES_PER_DAY;
            Optional<VenueHour> continuing = on(hours, yesterday.getDayOfWeek())
                    .filter(hour -> minuteOfYesterday < hour.getClosesMinute())
                    .findFirst();
            if (continuing.isPresent()) {
                return Optional.of(open(continuing.get(), minuteOfYesterday));
            }
        }

        // 2. 오늘 영업
        List<VenueHour> todays = on(hours, today.getDayOfWeek()).toList();
        if (closedDates.contains(today) || todays.isEmpty()) {
            return Optional.of(new OpenStatus(OpenState.DAY_OFF, null, null));
        }
        for (VenueHour hour : todays) {
            if (hour.getOpensMinute() <= minute && minute < hour.getClosesMinute()) {
                return Optional.of(open(hour, minute));
            }
        }
        return Optional.of(todays.stream()
                .filter(hour -> hour.getOpensMinute() > minute)
                .findFirst()
                .map(next -> new OpenStatus(OpenState.BEFORE_OPEN, toTime(next.getOpensMinute()), OpenTimeType.OPEN))
                .orElse(new OpenStatus(OpenState.CLOSED, null, null)));
    }

    /** 그 요일에 시작하는 영업, 여는 시각 순 */
    private static Stream<VenueHour> on(List<VenueHour> hours, DayOfWeek dayOfWeek) {
        return hours.stream()
                .filter(hour -> hour.getDayOfWeek() == dayOfWeek)
                .sorted(Comparator.comparingInt(VenueHour::getOpensMinute));
    }

    /** 주문 마감 · 입장 마감 · 닫는 시각 중 아직 지나지 않은 가장 이른 시각 */
    private static OpenStatus open(VenueHour hour, int minute) {
        int deadline = hour.getClosesMinute();
        OpenTimeType type = OpenTimeType.CLOSE;
        if (isEarlierDeadline(hour.getLastOrderMinute(), minute, deadline)) {
            deadline = hour.getLastOrderMinute();
            type = OpenTimeType.LAST_ORDER;
        }
        if (isEarlierDeadline(hour.getLastEntryMinute(), minute, deadline)) {
            deadline = hour.getLastEntryMinute();
            type = OpenTimeType.LAST_ENTRY;
        }
        return new OpenStatus(OpenState.OPEN, toTime(deadline), type);
    }

    private static boolean isEarlierDeadline(Integer candidate, int minute, int deadline) {
        return candidate != null && candidate > minute && candidate < deadline;
    }

    /** 1620분 → 03:00 (자정을 넘긴 시간은 다음 날 시각으로) */
    private static LocalTime toTime(int minute) {
        int minuteOfDay = minute % MINUTES_PER_DAY;
        return LocalTime.of(minuteOfDay / 60, minuteOfDay % 60);
    }
}
