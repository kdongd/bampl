package kr.bampl.user.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.assertj.core.api.Assertions.assertThat;

import kr.bampl.auth.service.TokenService;
import kr.bampl.neighborhood.repository.NeighborhoodRepository;
import kr.bampl.review.repository.SaveRepository;
import kr.bampl.support.IntegrationTest;
import kr.bampl.user.entity.User;
import kr.bampl.user.repository.UserRepository;
import kr.bampl.venue.entity.Venue;
import kr.bampl.venue.entity.VenueCategory;
import kr.bampl.venue.repository.VenueRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@IntegrationTest
class MeApiTest {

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

    @Autowired
    SaveRepository saveRepository;

    @Test
    void 처음에는_닉네임이_없고_바꾸면_내_정보에_보인다() throws Exception {
        String token = token("a@bampl.kr");

        mockMvc.perform(get("/api/me").header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$.nickname").doesNotExist());
        rename(token, "  밤산책_92 ")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nickname").value("밤산책_92"));
        mockMvc.perform(get("/api/me").header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$.nickname").value("밤산책_92"));
    }

    @Test
    void 닉네임은_2에서_12자_한글_영문_숫자_밑줄만() throws Exception {
        String token = token("a@bampl.kr");

        rename(token, "밤").andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_INPUT"));
        rename(token, "열세글자가넘는아주긴닉네임").andExpect(status().isBadRequest());
        rename(token, "밤 플").andExpect(status().isBadRequest());
        rename(token, "night!").andExpect(status().isBadRequest());
        rename(token, "nightwalker").andExpect(status().isOk());
    }

    @Test
    void 탈퇴하면_닉네임과_세이브가_지워진다() throws Exception {
        User user = userRepository.save(User.withPassword("a@bampl.kr", "hash"));
        String token = tokenService.issue(user).accessToken();
        Venue venue = Venue.create("바 라임", VenueCategory.BAR, neighborhoodRepository.findByName("성수").orElseThrow(), "서울 성수");
        venue.publish();
        venueRepository.save(venue);
        rename(token, "nightwalker");
        mockMvc.perform(put("/api/venues/{id}/save", venue.getId()).header("Authorization", "Bearer " + token))
                .andExpect(status().isNoContent());

        mockMvc.perform(delete("/api/me").header("Authorization", "Bearer " + token)).andExpect(status().isNoContent());

        assertThat(userRepository.findById(user.getId()).orElseThrow().getNickname()).isNull();
        assertThat(saveRepository.findMine(user.getId())).isEmpty();
    }

    @Test
    void 로그인하지_않으면_고칠_수_없다() throws Exception {
        mockMvc.perform(patch("/api/me").contentType(MediaType.APPLICATION_JSON).content("{\"nickname\":\"nightwalker\"}"))
                .andExpect(status().isUnauthorized());
    }

    private ResultActions rename(String token, String nickname) throws Exception {
        return mockMvc.perform(patch("/api/me")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"nickname\":\"" + nickname + "\"}"));
    }

    private String token(String email) {
        return tokenService.issue(userRepository.save(User.withPassword(email, "hash"))).accessToken();
    }
}
