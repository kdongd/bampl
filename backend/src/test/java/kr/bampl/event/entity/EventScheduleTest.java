package kr.bampl.event.entity;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Set;
import kr.bampl.event.entity.EventSchedule.Occurrence;
import kr.bampl.user.entity.User;
import kr.bampl.venue.entity.Venue;
import kr.bampl.venue.entity.VenueCategory;
import org.junit.jupiter.api.Test;

class EventScheduleTest {

    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");

    /** 2026-12-04 (금) */
    private static final LocalDate FRIDAY = LocalDate.of(2026, 12, 4);

    @Test
    void 한_번만_열리는_행사는_범위_안이면_한_칸() {
        Event event = event(FRIDAY.atTime(21, 0), 7);

        assertThat(starts(EventSchedule.between(event, FRIDAY, FRIDAY.plusDays(6), SEOUL)))
                .containsExactly(FRIDAY.atTime(21, 0));
        assertThat(EventSchedule.between(event, FRIDAY.plusDays(1), FRIDAY.plusDays(6), SEOUL)).isEmpty();
    }

    @Test
    void 매주_금요일_행사는_금요일마다_같은_시각() {
        Event event = event(FRIDAY.atTime(21, 0), 7);
        event.repeat(Set.of(DayOfWeek.FRIDAY), null);

        assertThat(starts(EventSchedule.between(event, FRIDAY, FRIDAY.plusDays(20), SEOUL)))
                .containsExactly(FRIDAY.atTime(21, 0), FRIDAY.plusDays(7).atTime(21, 0), FRIDAY.plusDays(14).atTime(21, 0));
    }

    @Test
    void 금토_두_요일과_밤샘() {
        Event event = event(FRIDAY.atTime(23, 0), 6);
        event.repeat(Set.of(DayOfWeek.FRIDAY, DayOfWeek.SATURDAY), null);

        List<Occurrence> occurrences = EventSchedule.between(event, FRIDAY, FRIDAY.plusDays(7), SEOUL);

        assertThat(starts(occurrences)).containsExactly(
                FRIDAY.atTime(23, 0), FRIDAY.plusDays(1).atTime(23, 0), FRIDAY.plusDays(7).atTime(23, 0));
        // 끝은 다음 날 새벽
        assertThat(occurrences.get(1).endsAt().atZone(SEOUL).toLocalDateTime()).isEqualTo(FRIDAY.plusDays(2).atTime(5, 0));
    }

    @Test
    void 범위_전에_시작한_반복_행사도_범위_안_회차는_보인다() {
        Event event = event(FRIDAY.minusWeeks(3).atTime(21, 0), 3);
        event.repeat(Set.of(DayOfWeek.FRIDAY), null);

        assertThat(starts(EventSchedule.between(event, FRIDAY, FRIDAY.plusDays(6), SEOUL)))
                .containsExactly(FRIDAY.atTime(21, 0));
    }

    @Test
    void 끝나는_날과_쉬는_날은_빠진다() {
        Event event = event(FRIDAY.atTime(21, 0), 3);
        event.repeat(Set.of(DayOfWeek.FRIDAY), FRIDAY.plusDays(14));
        event.skip(FRIDAY.plusDays(7));

        assertThat(starts(EventSchedule.between(event, FRIDAY, FRIDAY.plusDays(30), SEOUL)))
                .containsExactly(FRIDAY.atTime(21, 0), FRIDAY.plusDays(14).atTime(21, 0));
    }

    private static Event event(LocalDateTime startsAt, int hours) {
        Venue venue = Venue.create("밤플 클럽", VenueCategory.CLUB, null, "서울 성동구 성수이로 1");
        return Event.atVenue(User.withPassword("host@bampl.kr", "hash"), venue, EventCategory.PARTY_DJ, "하우스 나잇",
                startsAt.atZone(SEOUL).toInstant(), startsAt.plusHours(hours).atZone(SEOUL).toInstant(), EventStatus.PUBLISHED);
    }

    private static List<LocalDateTime> starts(List<Occurrence> occurrences) {
        return occurrences.stream().map(occurrence -> occurrence.startsAt().atZone(SEOUL).toLocalDateTime()).toList();
    }
}
