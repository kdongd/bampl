package kr.bampl.global;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import kr.bampl.support.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

/** 앱이 보내는 Accept-Language에 맞춰 고정 글자(태그 · 에러 메시지 등)를 바꾼다 */
@IntegrationTest
class LanguageApiTest {

    @Autowired
    MockMvc mockMvc;

    @Test
    void 언어를_안_보내면_한국어() throws Exception {
        mockMvc.perform(get("/api/review-options"))
                .andExpect(jsonPath("$.tagGroups[0].label").value("술 · 음식 · 가격"))
                .andExpect(jsonPath("$.questions[0].answers[0].label").value("바로 입장"));
    }

    @Test
    void 영어를_원하면_영어() throws Exception {
        mockMvc.perform(get("/api/review-options").header(HttpHeaders.ACCEPT_LANGUAGE, "en-US,en;q=0.9"))
                .andExpect(jsonPath("$.tagGroups[0].label").value("Drinks · Food · Price"))
                .andExpect(jsonPath("$.tagGroups[0].tags[0].label").value("Many drinks"))
                .andExpect(jsonPath("$.questions[0].label").value("Wait time"))
                .andExpect(jsonPath("$.questions[0].answers[0].label").value("No wait"));
    }

    @Test
    void 한국어_영어가_아니면_한국어() throws Exception {
        mockMvc.perform(get("/api/review-options").header(HttpHeaders.ACCEPT_LANGUAGE, "fr-FR"))
                .andExpect(jsonPath("$.questions[0].answers[0].label").value("바로 입장"));
    }

    @Test
    void 에러_메시지도_영어() throws Exception {
        mockMvc.perform(get("/api/venues/{id}", 999_999).header(HttpHeaders.ACCEPT_LANGUAGE, "en"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Place not found."));
        mockMvc.perform(get("/api/venues/abc").header(HttpHeaders.ACCEPT_LANGUAGE, "en"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].reason").value("Invalid format."));
    }

    @Test
    void 입력_검증_메시지도_영어() throws Exception {
        mockMvc.perform(get("/api/venues").param("south", "37.5").header(HttpHeaders.ACCEPT_LANGUAGE, "en"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].reason").value("Map bounds need all of south, north, west and east."));
        mockMvc.perform(get("/api/venues").param("south", "37.5"))
                .andExpect(jsonPath("$.errors[0].reason").value("지도 범위는 south, north, west, east를 모두 보내야 합니다."));
    }

    @Test
    void 로그인_필요도_영어() throws Exception {
        mockMvc.perform(patch("/api/me").header(HttpHeaders.ACCEPT_LANGUAGE, "en")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"nickname\":\"nightwalker\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Please log in."));
    }
}
