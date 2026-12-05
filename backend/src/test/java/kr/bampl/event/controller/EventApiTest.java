package kr.bampl.event.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Set;
import kr.bampl.event.entity.Event;
import kr.bampl.event.entity.EventCategory;
import kr.bampl.event.entity.EventStatus;
import kr.bampl.event.repository.EventRepository;
import kr.bampl.neighborhood.entity.Neighborhood;
import kr.bampl.neighborhood.repository.NeighborhoodRepository;
import kr.bampl.support.FixedClock;
import kr.bampl.support.IntegrationTest;
import kr.bampl.user.entity.User;
import kr.bampl.user.repository.UserRepository;
import kr.bampl.venue.entity.Venue;
import kr.bampl.venue.entity.VenueCategory;
import kr.bampl.venue.repository.VenueRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@IntegrationTest
class EventApiTest {

    /** 테스트 속 "지금": 2026-12-04 (금) 18:00 */
    private static final LocalDate TODAY = LocalDate.of(2026, 12, 4);

    @Autowired
    MockMvc mockMvc;

    @Autowired
    EventRepository eventRepository;

    @Autowired
    VenueRepository venueRepository;

    @Autowired
    NeighborhoodRepository neighborhoodRepository;

    @Autowired
    UserRepository userRepository;

    @MockitoBean
    Clock clock;

    private User host;
    private Venue seongsuClub;
    private Venue hongdaeBar;

    @BeforeEach
    void setUp() {
        FixedClock.fix(clock, TODAY.atTime(18, 0));
        host = userRepository.save(User.withPassword("host@bampl.kr", "hash"));
        seongsuClub = venue("밤플 클럽", VenueCategory.CLUB, "성수");
        hongdaeBar = venue("밤플 바", VenueCategory.BAR, "홍대");
    }

    @Test
    void 이번_주_행사는_가까운_순이고_반복_행사는_회차마다_한_칸() throws Exception {
        Event friday = save(seongsuClub, EventCategory.PARTY_DJ, "금요일 하우스 나잇", TODAY.atTime(22, 0), 6);
        friday.repeat(Set.of(DayOfWeek.FRIDAY), null);
        save(hongdaeBar, EventCategory.TASTING_CLASS, "위스키 시음회", TODAY.plusDays(1).atTime(20, 0), 2);

        mockMvc.perform(get("/api/events/this-week"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].title").value("금요일 하우스 나잇"))
                .andExpect(jsonPath("$[0].startsAt").value("2026-12-04T22:00:00+09:00"))
                .andExpect(jsonPath("$[0].endsAt").value("2026-12-05T04:00:00+09:00"))
                .andExpect(jsonPath("$[0].categoryLabel").value("파티 · DJ"))
                .andExpect(jsonPath("$[0].place.name").value("밤플 클럽"))
                .andExpect(jsonPath("$[0].place.neighborhood.name").value("성수"))
                .andExpect(jsonPath("$[1].title").value("위스키 시음회"));

        mockMvc.perform(get("/api/events").param("to", TODAY.plusDays(13).toString()))
                .andExpect(jsonPath("$.events.length()").value(3))
                .andExpect(jsonPath("$.events[2].startsAt").value("2026-12-11T22:00:00+09:00"));
    }

    @Test
    void 끝난_회차_취소된_행사_공개_전_행사는_빠진다() throws Exception {
        save(seongsuClub, EventCategory.PARTY_DJ, "끝난 낮 행사", TODAY.atTime(13, 0), 3);
        save(seongsuClub, EventCategory.PARTY_DJ, "취소된 행사", TODAY.atTime(22, 0), 3).cancel();
        eventRepository.save(Event.atVenue(host, seongsuClub, EventCategory.PARTY_DJ, "매장 확인 대기",
                at(TODAY.atTime(22, 0)), at(TODAY.atTime(23, 0)), EventStatus.WAITING_VENUE));
        // 어제 밤에 시작해 아직 열리는 행사는 어제 행사라 오늘부터 목록에는 없다
        save(seongsuClub, EventCategory.PARTY_DJ, "보이는 행사", TODAY.atTime(20, 0), 3);

        mockMvc.perform(get("/api/events"))
                .andExpect(jsonPath("$.events.length()").value(1))
                .andExpect(jsonPath("$.events[0].title").value("보이는 행사"));
    }

    @Test
    void 종류와_동네로_거른다() throws Exception {
        save(seongsuClub, EventCategory.PARTY_DJ, "성수 파티", TODAY.atTime(22, 0), 3);
        save(hongdaeBar, EventCategory.TASTING_CLASS, "홍대 시음회", TODAY.atTime(20, 0), 2);
        Long hongdae = hongdaeBar.getNeighborhood().getId();

        mockMvc.perform(get("/api/events").param("category", "PARTY_DJ"))
                .andExpect(jsonPath("$.events.length()").value(1))
                .andExpect(jsonPath("$.events[0].title").value("성수 파티"));
        mockMvc.perform(get("/api/events").param("neighborhoodId", hongdae.toString()))
                .andExpect(jsonPath("$.events.length()").value(1))
                .andExpect(jsonPath("$.events[0].title").value("홍대 시음회"));
    }

    @Test
    void 다음_페이지는_커서로_이어진다() throws Exception {
        Event weekly = save(seongsuClub, EventCategory.PARTY_DJ, "매일 파티", TODAY.atTime(21, 0), 2);
        weekly.repeat(Set.of(DayOfWeek.values()), null);

        String body = mockMvc.perform(get("/api/events").param("size", "4"))
                .andExpect(jsonPath("$.events.length()").value(4))
                .andExpect(jsonPath("$.nextCursor").isNotEmpty())
                .andReturn().getResponse().getContentAsString();
        String cursor = com.jayway.jsonpath.JsonPath.read(body, "$.nextCursor");

        mockMvc.perform(get("/api/events").param("size", "4").param("cursor", cursor))
                .andExpect(jsonPath("$.events.length()").value(3))
                .andExpect(jsonPath("$.events[0].startsAt").value("2026-12-08T21:00:00+09:00"))
                .andExpect(jsonPath("$.nextCursor").isEmpty());
    }

    @Test
    void 날짜_범위는_31일까지() throws Exception {
        mockMvc.perform(get("/api/events").param("from", "2026-12-04").param("to", "2027-01-04"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
        mockMvc.perform(get("/api/events").param("from", "2026-12-04").param("to", "2026-12-03"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void 상세는_다가오는_회차와_예매_링크를_준다() throws Exception {
        Event event = save(seongsuClub, EventCategory.PARTY_DJ, "금요일 하우스 나잇", TODAY.atTime(22, 0), 6);
        event.repeat(Set.of(DayOfWeek.FRIDAY), TODAY.plusWeeks(2));
        event.skip(TODAY.plusWeeks(1));

        mockMvc.perform(get("/api/events/{id}", event.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("금요일 하우스 나잇"))
                .andExpect(jsonPath("$.place.venueId").value(seongsuClub.getId()))
                .andExpect(jsonPath("$.weekdays[0]").value("FRIDAY"))
                .andExpect(jsonPath("$.upcoming.length()").value(2))
                .andExpect(jsonPath("$.upcoming[1].startsAt").value("2026-12-18T22:00:00+09:00"));
    }

    @Test
    void 공개_전_행사_상세는_404() throws Exception {
        Event waiting = eventRepository.save(Event.atVenue(host, seongsuClub, EventCategory.PARTY_DJ, "매장 확인 대기",
                at(TODAY.atTime(22, 0)), at(TODAY.atTime(23, 0)), EventStatus.WAITING_VENUE));

        mockMvc.perform(get("/api/events/{id}", waiting.getId()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("EVENT_NOT_FOUND"));
    }

    private Event save(Venue venue, EventCategory category, String title, LocalDateTime startsAt, int hours) {
        return eventRepository.save(Event.atVenue(host, venue, category, title,
                at(startsAt), at(startsAt.plusHours(hours)), EventStatus.PUBLISHED));
    }

    private Venue venue(String name, VenueCategory category, String neighborhood) {
        Neighborhood found = neighborhoodRepository.findByName(neighborhood).orElseThrow();
        Venue venue = Venue.create(name, category, found, "서울 " + neighborhood);
        venue.publish();
        return venueRepository.save(venue);
    }

    private static java.time.Instant at(LocalDateTime time) {
        return time.atZone(FixedClock.SEOUL).toInstant();
    }
}
