package kr.bampl.review.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import kr.bampl.auth.service.TokenService;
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
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@IntegrationTest
class ReviewApiTest {

    @Autowired
    MockMvc mockMvc;

    @Autowired
    UserRepository userRepository;

    @Autowired
    VenueRepository venueRepository;

    @Autowired
    NeighborhoodRepository neighborhoodRepository;

    @Autowired
    TokenService tokenService;

    private Venue venue;
    private Venue draft;

    @BeforeEach
    void setUp() {
        venue = venue("밤플 바", true);
        draft = venue("작성 중인 바", false);
    }

    @Test
    void 리뷰는_매장마다_하나이고_다시_쓰면_고친다() throws Exception {
        String token = token("a@bampl.kr");

        write(token, venue, "{\"rating\":5,\"tags\":[\"MUSIC_GOOD\",\"COZY\"],\"companion\":\"FRIEND\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rating").value(5))
                .andExpect(jsonPath("$.companion").value("FRIEND"));
        write(token, venue, "{\"rating\":3,\"tags\":[\"COZY\"]}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.companion").doesNotExist());

        mockMvc.perform(get("/api/venues/{id}/reviews", venue.getId()).header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$.rating.count").value(1))
                .andExpect(jsonPath("$.rating.average").doesNotExist())
                .andExpect(jsonPath("$.tags.length()").value(1))
                .andExpect(jsonPath("$.tags[0].value").value("COZY"))
                .andExpect(jsonPath("$.questions.length()").value(0))
                .andExpect(jsonPath("$.myReview.rating").value(3));
        mockMvc.perform(get("/api/me/reviews").header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].venueName").value("밤플 바"));
    }

    @Test
    void 평균은_리뷰_5개부터_보이고_30퍼센트_3명_이상_태그가_매장_특징() throws Exception {
        int[] ratings = {5, 4, 4, 5, 3, 4, 5, 4, 3, 5};
        for (int i = 0; i < ratings.length; i++) {
            String tags = i < 3 ? "[\"MUSIC_GOOD\",\"COZY\"]" : i < 5 ? "[\"COZY\"]" : "[\"KIND\"]";
            String body = "{\"rating\":" + ratings[i] + ",\"tags\":" + tags
                    + (i < 4 ? ",\"waitTime\":\"" + (i == 0 ? "MIN_10" : "NONE") + "\"" : "") + "}";
            write(token("u" + i + "@bampl.kr"), venue, body).andExpect(status().isOk());
        }

        // 별점 합 42 / 10 = 4.2. COZY 5명 · KIND 5명 · MUSIC_GOOD 3명(30%) 모두 특징
        mockMvc.perform(get("/api/venues/{id}/reviews", venue.getId()))
                .andExpect(jsonPath("$.rating.average").value(4.2))
                .andExpect(jsonPath("$.rating.count").value(10))
                .andExpect(jsonPath("$.tags[2].value").value("MUSIC_GOOD"))
                .andExpect(jsonPath("$.tags[2].feature").value(true))
                .andExpect(jsonPath("$.questions[0].value").value("WAIT_TIME"))
                .andExpect(jsonPath("$.questions[0].answeredCount").value(4))
                .andExpect(jsonPath("$.questions[0].answers[0].label").value("바로 입장"))
                .andExpect(jsonPath("$.questions[0].answers[0].count").value(3))
                .andExpect(jsonPath("$.myReview").doesNotExist());

        mockMvc.perform(get("/api/venues/{id}", venue.getId()))
                .andExpect(jsonPath("$.rating.average").value(4.2))
                .andExpect(jsonPath("$.saved").value(false));
        mockMvc.perform(get("/api/venues"))
                .andExpect(jsonPath("$.venues[0].rating.count").value(10));
    }

    @Test
    void 리뷰를_지우면_집계에서도_빠진다() throws Exception {
        String token = token("a@bampl.kr");
        write(token, venue, "{\"rating\":4,\"tags\":[\"COZY\"],\"purpose\":\"DATE\"}");

        mockMvc.perform(delete("/api/venues/{id}/review", venue.getId()).header("Authorization", "Bearer " + token))
                .andExpect(status().isNoContent());
        mockMvc.perform(delete("/api/venues/{id}/review", venue.getId()).header("Authorization", "Bearer " + token))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("REVIEW_NOT_FOUND"));

        mockMvc.perform(get("/api/venues/{id}/reviews", venue.getId()))
                .andExpect(jsonPath("$.rating.count").value(0))
                .andExpect(jsonPath("$.tags.length()").value(0))
                .andExpect(jsonPath("$.questions.length()").value(0));
    }

    @Test
    void 잘못된_리뷰는_받지_않는다() throws Exception {
        String token = token("a@bampl.kr");

        write(token, venue, "{\"rating\":6,\"tags\":[\"COZY\"]}").andExpect(status().isBadRequest());
        write(token, venue, "{\"rating\":4,\"tags\":[]}").andExpect(status().isBadRequest());
        write(token, venue, "{\"rating\":4,\"tags\":[\"COZY\",\"KIND\",\"CLEAN\",\"CALM\",\"DJ_GOOD\",\"SPACIOUS\"]}")
                .andExpect(status().isBadRequest());
        write(token, draft, "{\"rating\":4,\"tags\":[\"COZY\"]}").andExpect(status().isNotFound());
        write(null, venue, "{\"rating\":4,\"tags\":[\"COZY\"]}").andExpect(status().isUnauthorized());
    }

    @Test
    void 세이브는_두_번_눌러도_하나이고_목록과_상세에_표시된다() throws Exception {
        String token = token("a@bampl.kr");

        for (int i = 0; i < 2; i++) {
            mockMvc.perform(put("/api/venues/{id}/save", venue.getId()).header("Authorization", "Bearer " + token))
                    .andExpect(status().isNoContent());
        }
        mockMvc.perform(get("/api/me/saves").header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].name").value("밤플 바"))
                .andExpect(jsonPath("$[0].saved").value(true));
        mockMvc.perform(get("/api/venues/{id}", venue.getId()).header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$.saved").value(true));
        mockMvc.perform(get("/api/venues/{id}", venue.getId()).header("Authorization", "Bearer " + token("b@bampl.kr")))
                .andExpect(jsonPath("$.saved").value(false));

        mockMvc.perform(delete("/api/venues/{id}/save", venue.getId()).header("Authorization", "Bearer " + token))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/me/saves").header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$.length()").value(0));
        mockMvc.perform(put("/api/venues/{id}/save", venue.getId())).andExpect(status().isUnauthorized());
    }

    @Test
    void 리뷰_선택지는_태그_31개와_질문_4개() throws Exception {
        mockMvc.perform(get("/api/review-options"))
                .andExpect(jsonPath("$.maxTags").value(5))
                .andExpect(jsonPath("$.tagGroups.length()").value(3))
                .andExpect(jsonPath("$.tagGroups[0].tags.length()").value(8))
                .andExpect(jsonPath("$.tagGroups[1].tags.length()").value(15))
                .andExpect(jsonPath("$.tagGroups[2].tags.length()").value(8))
                .andExpect(jsonPath("$.questions.length()").value(4))
                .andExpect(jsonPath("$.questions[0].answers[0].label").value("바로 입장"));
    }

    private ResultActions write(String token, Venue target, String body) throws Exception {
        var request = put("/api/venues/{id}/review", target.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);
        if (token != null) {
            request.header("Authorization", "Bearer " + token);
        }
        return mockMvc.perform(request);
    }

    private String token(String email) {
        return tokenService.issue(userRepository.save(User.withPassword(email, "hash"))).accessToken();
    }

    private Venue venue(String name, boolean published) {
        Venue venue = Venue.create(name, VenueCategory.BAR, neighborhoodRepository.findByName("성수").orElseThrow(),
                "서울 성수");
        if (published) {
            venue.publish();
        }
        return venueRepository.save(venue);
    }
}
