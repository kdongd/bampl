package kr.bampl.auth.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.mock;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import kr.bampl.auth.social.SocialClient;
import kr.bampl.auth.social.SocialClients;
import kr.bampl.auth.social.SocialProfile;
import kr.bampl.user.entity.SocialProvider;
import kr.bampl.user.entity.User;
import kr.bampl.user.repository.UserRepository;
import kr.bampl.support.IntegrationTest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.web.util.UriComponentsBuilder;

@IntegrationTest
class SocialAuthApiTest {

    private static final String RETURN_URL = "bampl://auth";

    @Autowired
    MockMvc mockMvc;

    @Autowired
    ObjectMapper objectMapper;

    @Autowired
    UserRepository userRepository;

    @Autowired
    PasswordEncoder passwordEncoder;

    @MockitoBean
    SocialClients socialClients;

    private final SocialClient kakao = mock(SocialClient.class);

    @BeforeEach
    void setUp() {
        given(socialClients.get(SocialProvider.KAKAO)).willReturn(kakao);
        given(kakao.authorizeUrl(anyString())).willAnswer(call -> "https://kauth.kakao.com/oauth/authorize?state=" + call.getArgument(0));
    }

    @Test
    void 처음_오는_소셜_회원은_가입하고_로그인한다() throws Exception {
        profileIs("kakao-1", "mina@bampl.kr");

        JsonNode login = read(postJson("/api/auth/social/exchange", "{\"ticket\":\"" + loginTicket() + "\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.email").value("mina@bampl.kr"))
                .andExpect(jsonPath("$.user.providers[0]").value("KAKAO"))
                .andExpect(jsonPath("$.user.hasPassword").value(false)));

        assertThat(login.get("accessToken").asText()).isNotBlank();
    }

    @Test
    void 이미_연결한_소셜_회원은_같은_계정으로_로그인한다() throws Exception {
        User user = userRepository.save(User.withSocial(null, SocialProvider.KAKAO, "kakao-1"));
        profileIs("kakao-1", null);

        postJson("/api/auth/social/exchange", "{\"ticket\":\"" + loginTicket() + "\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.id").value(user.getId()));
    }

    @Test
    void 같은_이메일로_가입한_회원이_있으면_비밀번호를_확인하고_연결한다() throws Exception {
        User user = userRepository.save(User.withPassword("mina@bampl.kr", passwordEncoder.encode("night1234")));
        profileIs("kakao-1", "mina@bampl.kr");
        String ticket = loginTicket();

        postJson("/api/auth/social/exchange", "{\"ticket\":\"" + ticket + "\"}")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("LINK_REQUIRED"))
                .andExpect(jsonPath("$.errors[0].reason").value("mina@bampl.kr"));

        postJson("/api/auth/social/link", "{\"ticket\":\"" + ticket + "\",\"password\":\"wrong1234\"}")
                .andExpect(status().isUnauthorized());
        postJson("/api/auth/social/link", "{\"ticket\":\"" + ticket + "\",\"password\":\"night1234\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.id").value(user.getId()))
                .andExpect(jsonPath("$.user.providers[0]").value("KAKAO"));

        // 일회용 코드는 다시 쓸 수 없다
        postJson("/api/auth/social/exchange", "{\"ticket\":\"" + ticket + "\"}").andExpect(status().isUnauthorized());
    }

    @Test
    void 로그인을_취소하면_앱에_취소를_알린다() throws Exception {
        String state = startState();

        mockMvc.perform(get("/api/auth/social/kakao/callback").param("state", state).param("error", "access_denied"))
                .andExpect(status().isSeeOther())
                .andExpect(result -> assertThat(result.getResponse().getHeader("Location")).isEqualTo(RETURN_URL + "#error=cancelled"));
    }

    @Test
    void 모르는_state로_돌아오면_거절한다() throws Exception {
        mockMvc.perform(get("/api/auth/social/kakao/callback").param("state", "forged").param("code", "abc"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void 허용하지_않은_주소로는_돌려보내지_않는다() throws Exception {
        postJson("/api/auth/social/kakao/start", "{\"returnUrl\":\"https://evil.example.com/steal\"}")
                .andExpect(status().isBadRequest());
    }

    @Test
    void 없는_제공자는_400() throws Exception {
        postJson("/api/auth/social/facebook/start", "{\"returnUrl\":\"" + RETURN_URL + "\"}")
                .andExpect(status().isBadRequest());
    }

    private void profileIs(String providerUserId, String email) {
        given(kakao.fetchProfile(anyString(), anyString()))
                .willReturn(new SocialProfile(SocialProvider.KAKAO, providerUserId, email));
    }

    /** 시작 → 콜백까지 거쳐 앱 주소로 받은 일회용 코드 */
    private String loginTicket() throws Exception {
        String state = startState();
        String location = mockMvc.perform(get("/api/auth/social/kakao/callback").param("state", state).param("code", "abc"))
                .andExpect(status().isSeeOther())
                .andReturn().getResponse().getHeader("Location");
        assertThat(location).startsWith(RETURN_URL + "#ticket=");
        return location.substring((RETURN_URL + "#ticket=").length());
    }

    private String startState() throws Exception {
        JsonNode start = read(postJson("/api/auth/social/kakao/start", "{\"returnUrl\":\"" + RETURN_URL + "\"}")
                .andExpect(status().isOk()));
        return UriComponentsBuilder.fromUriString(start.get("url").asText()).build().getQueryParams().getFirst("state");
    }

    private ResultActions postJson(String url, String json) throws Exception {
        return mockMvc.perform(post(url).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private JsonNode read(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
    }
}
