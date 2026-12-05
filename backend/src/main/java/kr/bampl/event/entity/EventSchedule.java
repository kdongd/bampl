package kr.bampl.event.entity;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * 행사의 회차를 펼친다. 목록 · 이번 주 · 상세가 모두 이것을 쓴다.
 *
 * - 첫 회는 항상 열린다 (반복 요일이 아니어도)
 * - 반복 행사는 첫 회 다음 날부터 고른 요일마다 같은 시각 · 같은 길이로 열린다
 * - 끝나는 날(repeatUntil)까지, 쉬는 날(skips)은 빼고
 * - 회차가 어느 날 것인지는 시작 날짜로 정한다 (금요일 밤샘 파티는 금요일 행사)
 */
public final class EventSchedule {

    /** 한 회차 */
    public record Occurrence(Event event, Instant startsAt, Instant endsAt) {
    }

    private EventSchedule() {
    }

    /** from ~ to (시작 날짜 기준, 둘 다 포함) 사이에 시작하는 회차 */
    public static List<Occurrence> between(Event event, LocalDate from, LocalDate to, ZoneId zone) {
        ZonedDateTime first = event.getStartsAt().atZone(zone);
        Duration length = Duration.between(event.getStartsAt(), event.getEndsAt());
        LocalDate firstDate = first.toLocalDate();

        List<Occurrence> occurrences = new ArrayList<>();
        if (!firstDate.isBefore(from) && !firstDate.isAfter(to) && !event.getSkips().contains(firstDate)) {
            occurrences.add(new Occurrence(event, event.getStartsAt(), event.getEndsAt()));
        }
        if (!event.isRepeating()) {
            return occurrences;
        }

        LocalDate last = event.getRepeatUntil() == null || event.getRepeatUntil().isAfter(to) ? to : event.getRepeatUntil();
        LocalDate date = firstDate.plusDays(1).isBefore(from) ? from : firstDate.plusDays(1);
        for (; !date.isAfter(last); date = date.plusDays(1)) {
            if (event.getWeekdays().contains(date.getDayOfWeek()) && !event.getSkips().contains(date)) {
                Instant startsAt = first.with(date).toInstant();
                occurrences.add(new Occurrence(event, startsAt, startsAt.plus(length)));
            }
        }
        return occurrences;
    }
}
