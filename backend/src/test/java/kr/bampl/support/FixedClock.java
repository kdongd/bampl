package kr.bampl.support;

import static org.mockito.BDDMockito.given;

import java.time.Clock;
import java.time.LocalDateTime;
import java.time.ZoneId;

/**
 * 테스트 속 "지금"을 서울 시간으로 고정한다. @MockitoBean으로 바꿔 끼운 Clock에 쓴다.
 */
public final class FixedClock {

    public static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");

    private FixedClock() {
    }

    public static void fix(Clock clock, LocalDateTime now) {
        given(clock.getZone()).willReturn(SEOUL);
        given(clock.instant()).willReturn(now.atZone(SEOUL).toInstant());
    }
}
