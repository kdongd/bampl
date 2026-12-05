package kr.bampl.event.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import kr.bampl.auth.service.TokenService;
import kr.bampl.event.entity.Event;
import kr.bampl.event.entity.EventCategory;
import kr.bampl.event.entity.EventStatus;
import kr.bampl.event.repository.EventRepository;
import kr.bampl.neighborhood.repository.NeighborhoodRepository;
import kr.bampl.support.IntegrationTest;
import kr.bampl.user.entity.User;
import kr.bampl.user.repository.UserRepository;
import kr.bampl.venue.entity.Venue;
import kr.bampl.venue.entity.VenueCategory;
import kr.bampl.venue.repository.VenueRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

/** 행사 날짜는 지금(실제 시각) 기준으로 만든다 — 로그인 토큰도 실제 시각으로 확인하므로 시계를 고정하지 않는다 */
@IntegrationTest
class EventSaveApiTest {

    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");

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

    @Autowired
    TokenService tokenService;

    private User host;
    private Venue club;
    private LocalDateTime now;

    @BeforeEach
    void setUp() {
        now = LocalDateTime.now(SEOUL).withNano(0);
        host = userRepository.save(User.withPassword("host@bampl.kr", "hash"));
        Venue venue = Venue.create("밤플 클럽", VenueCategory.CLUB, neighborhoodRepository.findByName("성수").orElseThrow(),
                "서울 성수");
        venue.publish();
        club = venueRepository.save(venue);
    }

    @Test
    void 저장과_취소는_두_번_보내도_같고_상세에_저장_여부가_보인다() throws Exception {
        String token = token("a@bampl.kr");
        Event party = event("토요일 파티", now.plusDays(1), EventStatus.PUBLISHED);

        for (int i = 0; i < 2; i++) {
            save(token, party).andExpect(status().isNoContent());
        }
        mockMvc.perform(get("/api/events/{id}", party.getId()).header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$.saved").value(true));
        mockMvc.perform(get("/api/events/{id}", party.getId()))
                .andExpect(jsonPath("$.saved").value(false));
        mine(token).andExpect(jsonPath("$.length()").value(1));

        for (int i = 0; i < 2; i++) {
            mockMvc.perform(delete("/api/events/{id}/save", party.getId()).header("Authorization", "Bearer " + token))
                    .andExpect(status().isNoContent());
        }
        mine(token).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void 내가_저장한_행사는_다가오는_순_그_뒤에_끝난_행사() throws Exception {
        String token = token("a@bampl.kr");
        Event later = event("다음 주 파티", now.plusDays(7), EventStatus.PUBLISHED);
        Event soon = event("내일 파티", now.plusDays(1), EventStatus.PUBLISHED);
        Event ended = event("지난 파티", now.minusDays(3), EventStatus.PUBLISHED);
        save(token, ended);
        save(token, later);
        save(token, soon);

        mine(token)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3))
                .andExpect(jsonPath("$[0].title").value("내일 파티"))
                .andExpect(jsonPath("$[0].ended").value(false))
                .andExpect(jsonPath("$[0].place.name").value("밤플 클럽"))
                .andExpect(jsonPath("$[1].title").value("다음 주 파티"))
                .andExpect(jsonPath("$[2].title").value("지난 파티"))
                .andExpect(jsonPath("$[2].ended").value(true));
    }

    @Test
    void 취소된_행사는_목록에서_빠지고_공개_전_행사는_저장할_수_없다() throws Exception {
        String token = token("a@bampl.kr");
        Event party = event("취소될 파티", now.plusDays(2), EventStatus.PUBLISHED);
        save(token, party);
        party.cancel();
        Event waiting = event("매장 확인 대기", now.plusDays(2), EventStatus.WAITING_VENUE);

        mine(token).andExpect(jsonPath("$.length()").value(0));
        save(token, waiting)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("EVENT_NOT_FOUND"));
    }

    @Test
    void 로그인하지_않으면_저장할_수_없다() throws Exception {
        Event party = event("토요일 파티", now.plusDays(1), EventStatus.PUBLISHED);

        mockMvc.perform(put("/api/events/{id}/save", party.getId())).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/me/event-saves")).andExpect(status().isUnauthorized());
    }

    private ResultActions save(String token, Event event) throws Exception {
        return mockMvc.perform(put("/api/events/{id}/save", event.getId()).header("Authorization", "Bearer " + token));
    }

    private ResultActions mine(String token) throws Exception {
        return mockMvc.perform(get("/api/me/event-saves").header("Authorization", "Bearer " + token));
    }

    private Event event(String title, LocalDateTime startsAt, EventStatus status) {
        return eventRepository.save(Event.atVenue(host, club, EventCategory.PARTY_DJ, title,
                at(startsAt), at(startsAt.plusHours(3)), status));
    }

    private String token(String email) {
        return tokenService.issue(userRepository.save(User.withPassword(email, "hash"))).accessToken();
    }

    private static Instant at(LocalDateTime time) {
        return time.atZone(SEOUL).toInstant();
    }
}
