package kr.bampl.venue.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Clock;
import java.time.Instant;
import java.time.YearMonth;
import kr.bampl.neighborhood.repository.NeighborhoodRepository;
import kr.bampl.support.IntegrationTest;
import kr.bampl.venue.entity.Venue;
import kr.bampl.venue.entity.VenueCategory;
import kr.bampl.venue.repository.VenueRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

@IntegrationTest
class HotPlaceApiTest {

    @Autowired
    MockMvc mockMvc;

    @Autowired
    JdbcTemplate jdbc;

    @Autowired
    VenueRepository venueRepository;

    @Autowired
    NeighborhoodRepository neighborhoodRepository;

    @Autowired
    Clock clock;

    @Test
    void 이번_달_세이브_100개_이상만_세이브_순으로() throws Exception {
        Venue first = venue("일등 클럽", VenueCategory.CLUB);
        Venue second = venue("이등 바", VenueCategory.BAR);
        Venue short99 = venue("아쉬운 바", VenueCategory.BAR);
        Venue lastMonth = venue("지난달 바", VenueCategory.BAR);
        users(130);

        Instant thisMonth = YearMonth.now(clock).atDay(1).atStartOfDay(clock.getZone()).toInstant();
        saves(first, 120, thisMonth);
        saves(second, 100, thisMonth);
        saves(short99, 99, thisMonth);
        // 지난달 세이브는 아무리 많아도 세지 않는다
        saves(lastMonth, 130, thisMonth.minusSeconds(1));

        mockMvc.perform(get("/api/venues/hot-places"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.month").value(YearMonth.now(clock).toString()))
                .andExpect(jsonPath("$.minSaves").value(100))
                .andExpect(jsonPath("$.places.length()").value(2))
                .andExpect(jsonPath("$.places[0].rank").value(1))
                .andExpect(jsonPath("$.places[0].monthlySaves").value(120))
                .andExpect(jsonPath("$.places[0].venue.name").value("일등 클럽"))
                .andExpect(jsonPath("$.places[1].venue.name").value("이등 바"));

        // 업종을 고르면 그 업종 안에서 순위
        mockMvc.perform(get("/api/venues/hot-places").param("category", "BAR"))
                .andExpect(jsonPath("$.places.length()").value(1))
                .andExpect(jsonPath("$.places[0].rank").value(1))
                .andExpect(jsonPath("$.places[0].venue.name").value("이등 바"));
    }

    @Test
    void 기준을_넘은_매장이_없으면_빈_목록() throws Exception {
        mockMvc.perform(get("/api/venues/hot-places").param("category", "SOLO_BAR"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.places.length()").value(0));
    }

    private void users(int count) {
        for (int i = 0; i < count; i++) {
            jdbc.update("INSERT INTO users (email, role, status) VALUES (?, 'USER', 'ACTIVE')", "saver" + i + "@bampl.kr");
        }
    }

    /** 테스트 회원 앞에서부터 count명이 at 시각에 세이브 */
    private void saves(Venue venue, int count, Instant at) {
        jdbc.update("""
                INSERT INTO saves (user_id, venue_id, created_at)
                SELECT id, ?, ? FROM users WHERE email LIKE 'saver%@bampl.kr' ORDER BY id LIMIT ?
                """, venue.getId(), java.sql.Timestamp.from(at), count);
    }

    private Venue venue(String name, VenueCategory category) {
        Venue venue = Venue.create(name, category, neighborhoodRepository.findByName("성수").orElseThrow(), "서울 성수");
        venue.publish();
        return venueRepository.saveAndFlush(venue);
    }
}
