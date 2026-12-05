package kr.bampl.auth.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import kr.bampl.auth.mail.EmailSender;
import kr.bampl.support.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@IntegrationTest
class AuthApiTest {

    private static final String EMAIL = "mina@bampl.kr";
    private static final String PASSWORD = "night1234";

    @Autowired
    MockMvc mockMvc;

    @Autowired
    ObjectMapper objectMapper;

    @MockitoBean
    EmailSender emailSender;

    @Test
    void 메일_코드로_가입하면_바로_로그인된다() throws Exception {
        String code = sendCode("Mina@Bampl.kr", "SIGNUP");

        JsonNode body = read(postJson("/api/auth/signup",
                "{\"email\":\"MINA@bampl.kr\",\"password\":\"" + PASSWORD + "\",\"code\":\"" + code + "\"}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.email").value(EMAIL))
                .andExpect(jsonPath("$.user.hasPassword").value(true))
                .andExpect(jsonPath("$.user.role").value("USER")));

        mockMvc.perform(get("/api/me").header("Authorization", "Bearer " + body.get("accessToken").asText()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(EMAIL));
    }

    @Test
    void 코드가_틀리면_가입하지_않는다() throws Exception {
        String code = sendCode(EMAIL, "SIGNUP");
        String wrong = code.equals("000000") ? "111111" : "000000";

        postJson("/api/auth/signup", signupJson(wrong))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("EMAIL_CODE_INVALID"));
        postJson("/api/auth/login", loginJson(PASSWORD)).andExpect(status().isUnauthorized());
    }

    @Test
    void 코드는_1분에_한_번만_다시_받는다() throws Exception {
        sendCode(EMAIL, "SIGNUP");

        postJson("/api/auth/email-codes", "{\"email\":\"" + EMAIL + "\",\"purpose\":\"SIGNUP\"}")
                .andExpect(status().isTooManyRequests());
    }

    @Test
    void 이미_가입한_이메일은_가입_코드를_보내지_않는다() throws Exception {
        signup();

        postJson("/api/auth/email-codes", "{\"email\":\"" + EMAIL + "\",\"purpose\":\"SIGNUP\"}")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("EMAIL_DUPLICATED"));
    }

    @Test
    void 비밀번호_규칙에_맞지_않으면_400() throws Exception {
        postJson("/api/auth/signup", "{\"email\":\"" + EMAIL + "\",\"password\":\"onlyletters\",\"code\":\"123456\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
    }

    @Test
    void 비밀번호가_틀리면_로그인_실패() throws Exception {
        signup();

        postJson("/api/auth/login", loginJson("wrong1234"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("LOGIN_FAILED"));
        postJson("/api/auth/login", loginJson(PASSWORD)).andExpect(status().isOk());
    }

    @Test
    void 로그인_유지_토큰은_한_번_쓰면_바뀐다() throws Exception {
        JsonNode login = signup();
        String refreshToken = login.get("refreshToken").asText();

        JsonNode refreshed = read(postJson("/api/auth/refresh", "{\"refreshToken\":\"" + refreshToken + "\"}")
                .andExpect(status().isOk()));

        assertThat(refreshed.get("refreshToken").asText()).isNotEqualTo(refreshToken);
        postJson("/api/auth/refresh", "{\"refreshToken\":\"" + refreshToken + "\"}")
                .andExpect(status().isUnauthorized());
    }

    @Test
    void 로그아웃하면_그_기기의_로그인_유지_토큰을_못_쓴다() throws Exception {
        JsonNode login = signup();
        String refreshToken = login.get("refreshToken").asText();

        mockMvc.perform(post("/api/auth/logout")
                        .header("Authorization", "Bearer " + login.get("accessToken").asText())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshToken\":\"" + refreshToken + "\"}"))
                .andExpect(status().isNoContent());

        postJson("/api/auth/refresh", "{\"refreshToken\":\"" + refreshToken + "\"}")
                .andExpect(status().isUnauthorized());
    }

    @Test
    void 비밀번호를_바꾸면_새_비밀번호로_로그인하고_다른_기기는_로그아웃된다() throws Exception {
        JsonNode login = signup();
        String code = sendCode(EMAIL, "PASSWORD_RESET");

        postJson("/api/auth/password/reset",
                "{\"email\":\"" + EMAIL + "\",\"code\":\"" + code + "\",\"newPassword\":\"dawn5678\"}")
                .andExpect(status().isNoContent());

        postJson("/api/auth/login", loginJson(PASSWORD)).andExpect(status().isUnauthorized());
        postJson("/api/auth/login", loginJson("dawn5678")).andExpect(status().isOk());
        postJson("/api/auth/refresh", "{\"refreshToken\":\"" + login.get("refreshToken").asText() + "\"}")
                .andExpect(status().isUnauthorized());
    }

    @Test
    void 가입하지_않은_이메일로_비밀번호_찾기를_해도_성공처럼_보인다() throws Exception {
        // 어떤 이메일이 가입했는지 알 수 없게 한다
        postJson("/api/auth/email-codes", "{\"email\":\"nobody@bampl.kr\",\"purpose\":\"PASSWORD_RESET\"}")
                .andExpect(status().isNoContent());
    }

    @Test
    void 로그인하지_않으면_내_정보를_볼_수_없다() throws Exception {
        mockMvc.perform(get("/api/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
        mockMvc.perform(get("/api/me").header("Authorization", "Bearer not-a-token"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void 탈퇴하면_토큰을_못_쓰고_같은_이메일로_다시_가입할_수_있다() throws Exception {
        JsonNode login = signup();
        String accessToken = login.get("accessToken").asText();

        mockMvc.perform(delete("/api/me").header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/me").header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isUnauthorized());
        postJson("/api/auth/refresh", "{\"refreshToken\":\"" + login.get("refreshToken").asText() + "\"}")
                .andExpect(status().isUnauthorized());
        sendCode(EMAIL, "SIGNUP");
    }

    @Test
    void 일반_회원은_관리자_API를_쓸_수_없다() throws Exception {
        JsonNode login = signup();

        mockMvc.perform(get("/api/admin/venues").header("Authorization", "Bearer " + login.get("accessToken").asText()))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));
    }

    private JsonNode signup() throws Exception {
        String code = sendCode(EMAIL, "SIGNUP");
        return read(postJson("/api/auth/signup", signupJson(code)).andExpect(status().isCreated()));
    }

    /** 코드를 보내고, 메일로 나간 코드를 돌려준다 */
    private String sendCode(String email, String purpose) throws Exception {
        postJson("/api/auth/email-codes", "{\"email\":\"" + email + "\",\"purpose\":\"" + purpose + "\"}")
                .andExpect(status().isNoContent());
        ArgumentCaptor<String> code = ArgumentCaptor.forClass(String.class);
        verify(emailSender, org.mockito.Mockito.atLeastOnce()).sendCode(eq(EMAIL), anyString(), code.capture());
        return code.getValue();
    }

    private String signupJson(String code) {
        return "{\"email\":\"" + EMAIL + "\",\"password\":\"" + PASSWORD + "\",\"code\":\"" + code + "\"}";
    }

    private String loginJson(String password) {
        return "{\"email\":\"" + EMAIL + "\",\"password\":\"" + password + "\"}";
    }

    private ResultActions postJson(String url, String json) throws Exception {
        return mockMvc.perform(post(url).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private JsonNode read(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
    }
}
