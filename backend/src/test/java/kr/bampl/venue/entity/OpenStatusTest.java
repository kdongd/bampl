package kr.bampl.venue.entity;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Test;

class OpenStatusTest {

    /** 2026-12-04는 금요일, 다음 날 12-05는 토요일 */
    private static final LocalDate FRIDAY = LocalDate.of(2026, 12, 4);
    private static final LocalDate SATURDAY = FRIDAY.plusDays(1);

    /** 금 20:00 ~ 토 03:00 */
    private static final VenueHour FRIDAY_NIGHT = VenueHour.of(DayOfWeek.FRIDAY, 1200, 1620, null, null);

    @Test
    void 영업시간_안이면_영업_중이고_닫는_시각을_보여준다() {
        OpenStatus status = statusAt(List.of(FRIDAY_NIGHT), Set.of(), FRIDAY.atTime(21, 0));

        assertThat(status).isEqualTo(new OpenStatus(OpenState.OPEN, LocalTime.of(3, 0), OpenTimeType.CLOSE));
    }

    @Test
    void 열기_전이면_여는_시각을_보여준다() {
        OpenStatus status = statusAt(List.of(FRIDAY_NIGHT), Set.of(), FRIDAY.atTime(18, 0));

        assertThat(status).isEqualTo(new OpenStatus(OpenState.BEFORE_OPEN, LocalTime.of(20, 0), OpenTimeType.OPEN));
    }

    @Test
    void 오늘_영업이_끝났으면_영업_종료() {
        VenueHour early = VenueHour.of(DayOfWeek.FRIDAY, 1080, 1320, null, null);  // 18:00 ~ 22:00

        OpenStatus status = statusAt(List.of(early), Set.of(), FRIDAY.atTime(23, 0));

        assertThat(status.state()).isEqualTo(OpenState.CLOSED);
        assertThat(status.time()).isNull();
    }

    @Test
    void 그_요일_영업시간이_없으면_정기_휴무() {
        OpenStatus status = statusAt(List.of(FRIDAY_NIGHT), Set.of(), FRIDAY.minusDays(1).atTime(21, 0));

        assertThat(status.state()).isEqualTo(OpenState.DAY_OFF);
    }

    @Test
    void 임시_휴무일이면_휴무() {
        OpenStatus status = statusAt(List.of(FRIDAY_NIGHT), Set.of(FRIDAY), FRIDAY.atTime(21, 0));

        assertThat(status.state()).isEqualTo(OpenState.DAY_OFF);
    }

    @Test
    void 새벽에는_전날_시작한_영업이_이어진다() {
        OpenStatus status = statusAt(List.of(FRIDAY_NIGHT), Set.of(), SATURDAY.atTime(1, 0));

        assertThat(status).isEqualTo(new OpenStatus(OpenState.OPEN, LocalTime.of(3, 0), OpenTimeType.CLOSE));
    }

    @Test
    void 전날이_휴무면_새벽도_쉰다() {
        OpenStatus status = statusAt(List.of(FRIDAY_NIGHT), Set.of(FRIDAY), SATURDAY.atTime(1, 0));

        assertThat(status.state()).isEqualTo(OpenState.DAY_OFF);
    }

    @Test
    void 주문_마감이_먼저면_주문_마감_시각을_보여주고_지나면_닫는_시각() {
        VenueHour withLastOrder = VenueHour.of(DayOfWeek.FRIDAY, 1200, 1620, 1560, null);  // 02:00 주문 마감

        assertThat(statusAt(List.of(withLastOrder), Set.of(), SATURDAY.atTime(1, 0)))
                .isEqualTo(new OpenStatus(OpenState.OPEN, LocalTime.of(2, 0), OpenTimeType.LAST_ORDER));
        assertThat(statusAt(List.of(withLastOrder), Set.of(), SATURDAY.atTime(2, 30)))
                .isEqualTo(new OpenStatus(OpenState.OPEN, LocalTime.of(3, 0), OpenTimeType.CLOSE));
    }

    @Test
    void 입장_마감이_가장_먼저면_입장_마감_시각() {
        VenueHour club = VenueHour.of(DayOfWeek.FRIDAY, 1320, 1740, 1680, 1620);  // 03:00 입장 마감, 04:00 주문 마감

        assertThat(statusAt(List.of(club), Set.of(), SATURDAY.atTime(1, 0)))
                .isEqualTo(new OpenStatus(OpenState.OPEN, LocalTime.of(3, 0), OpenTimeType.LAST_ENTRY));
    }

    @Test
    void 영업시간이_하나도_없으면_상태를_모른다() {
        assertThat(OpenStatus.of(List.of(), Set.of(), FRIDAY.atTime(21, 0))).isEmpty();
    }

    private OpenStatus statusAt(List<VenueHour> hours, Set<LocalDate> closedDates, LocalDateTime now) {
        return OpenStatus.of(hours, closedDates, now).orElseThrow();
    }
}
