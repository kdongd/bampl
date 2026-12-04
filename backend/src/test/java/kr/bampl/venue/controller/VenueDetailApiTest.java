package kr.bampl.venue.controller;

import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Clock;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import kr.bampl.venue.entity.Venue;
import kr.bampl.venue.entity.VenueCategory;
import kr.bampl.venue.entity.VenueClosure;
import kr.bampl.venue.entity.VenueHour;
import kr.bampl.venue.entity.VenuePrice;
import kr.bampl.venue.repository.VenueClosureRepository;
import kr.bampl.venue.repository.VenueRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class VenueDetailApiTest {

    /** 테스트 속 "오늘": 2026-12-04 (금) */
    private static final LocalDate TODAY = LocalDate.of(2026, 12, 4);

    @Autowired
    MockMvc mockMvc;

    @Autowired
    VenueRepository venueRepository;

    @Autowired
    VenueClosureRepository venueClosureRepository;

    @MockitoBean
    Clock clock;

    @BeforeEach
    void fixToday() {
        ZoneId seoul = ZoneId.of("Asia/Seoul");
        given(clock.getZone()).willReturn(seoul);
        given(clock.instant()).willReturn(TODAY.atStartOfDay(seoul).toInstant());
    }

    @Test
    void 공개된_매장의_가격_영업시간_휴무일을_보여준다() throws Exception {
        Venue venue = Venue.create("밤플 바", VenueCategory.BAR, "성수", "서울 성동구 성수이로 1");
        venue.addMood("조용한");
        venue.addPrice(VenuePrice.fixed("칵테일", "1잔", 15000, 20000));
        venue.addPrice(VenuePrice.variable("위스키", "1잔"));
        venue.addPrice(VenuePrice.fixed("입장료", "1인", 0, null));
        // 금 20:00 ~ 토 03:00, 라스트오더 02:30
        venue.addHour(VenueHour.of(DayOfWeek.FRIDAY, 1200, 1620, 1590, null));
        venue.publish();
        venueRepository.save(venue);

        venueClosureRepository.save(VenueClosure.of(venue, TODAY.minusDays(1)));  // 지난 휴무: 안 보임
        venueClosureRepository.save(VenueClosure.of(venue, TODAY.plusDays(3)));   // 2주 안: 보임
        venueClosureRepository.save(VenueClosure.of(venue, TODAY.plusDays(20)));  // 2주 뒤: 안 보임

        mockMvc.perform(get("/api/venues/{id}", venue.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("밤플 바"))
                .andExpect(jsonPath("$.categoryLabel").value("바"))
                .andExpect(jsonPath("$.moods[0]").value("조용한"))
                .andExpect(jsonPath("$.prices[0].type").value("RANGE"))
                .andExpect(jsonPath("$.prices[1].type").value("VARIABLE"))
                .andExpect(jsonPath("$.prices[2].type").value("FREE"))
                .andExpect(jsonPath("$.hours[0].day").value("금"))
                .andExpect(jsonPath("$.hours[0].opens").value("20:00"))
                .andExpect(jsonPath("$.hours[0].closes").value("03:00"))
                .andExpect(jsonPath("$.hours[0].nextDay").value(true))
                .andExpect(jsonPath("$.hours[0].lastOrder").value("02:30"))
                .andExpect(jsonPath("$.closedDates.length()").value(1))
                .andExpect(jsonPath("$.closedDates[0]").value("2026-12-07"));
    }

    @Test
    void 작성_중인_매장은_없는_매장처럼_404() throws Exception {
        Venue draft = venueRepository.save(
                Venue.create("준비 중인 바", VenueCategory.BAR, "성수", "서울 성동구 성수이로 2"));

        mockMvc.perform(get("/api/venues/{id}", draft.getId()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("VENUE_NOT_FOUND"));
    }

    @Test
    void 매장_번호가_숫자가_아니면_400() throws Exception {
        mockMvc.perform(get("/api/venues/abc"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"))
                .andExpect(jsonPath("$.errors[0].field").value("venueId"));
    }
}
