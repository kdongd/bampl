package kr.bampl.user.controller;

import static org.hamcrest.Matchers.matchesPattern;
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
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MockMvc;

@IntegrationTest
class PublicProfileApiTest {

    @Autowired
    MockMvc mockMvc;

    @Autowired
    UserRepository userRepository;

    @Autowired
    TokenService tokenService;

    @Autowired
    VenueRepository venueRepository;

    @Autowired
    NeighborhoodRepository neighborhoodRepository;

    @Test
    void 로그인하지_않아도_공개_정보만_보인다() throws Exception {
        User user = User.withPassword("mina@bampl.kr", "hash");
        user.changeNickname("밤산책_92");
        user = userRepository.save(user);
        save(user, "바 라임");

        mockMvc.perform(get("/api/users/{id}/profile", user.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nickname").value("밤산책_92"))
                .andExpect(jsonPath("$.joinedMonth").value(matchesPattern("\\d{4}-\\d{2}")))
                .andExpect(jsonPath("$.reviewCount").value(0))
                .andExpect(jsonPath("$.saveCount").value(1))
                .andExpect(jsonPath("$.email").doesNotExist())
                .andExpect(jsonPath("$.providers").doesNotExist());
    }

    @Test
    void 탈퇴한_회원은_404() throws Exception {
        User user = userRepository.save(User.withPassword("mina@bampl.kr", "hash"));
        mockMvc.perform(delete("/api/me").header("Authorization", "Bearer " + tokenService.issue(user).accessToken()))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/users/{id}/profile", user.getId()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("USER_NOT_FOUND"));
    }

    @Test
    void 없는_회원은_404() throws Exception {
        mockMvc.perform(get("/api/users/{id}/profile", 999_999)).andExpect(status().isNotFound());
    }

    private void save(User user, String venueName) throws Exception {
        Venue venue = Venue.create(venueName, VenueCategory.BAR, neighborhoodRepository.findByName("성수").orElseThrow(), "서울 성수");
        venue.publish();
        venueRepository.save(venue);
        mockMvc.perform(put("/api/venues/{id}/save", venue.getId())
                        .header("Authorization", "Bearer " + tokenService.issue(user).accessToken()))
                .andExpect(status().isNoContent());
    }
}
