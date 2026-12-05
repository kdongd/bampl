package kr.bampl.auth.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.mock;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import kr.bampl.auth.service.TokenService;
import kr.bampl.auth.social.SocialClient;
import kr.bampl.auth.social.SocialClients;
import kr.bampl.auth.social.SocialProfile;
import kr.bampl.support.IntegrationTest;
import kr.bampl.user.entity.SocialProvider;
import kr.bampl.user.entity.User;
import kr.bampl.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.web.util.UriComponentsBuilder;

@IntegrationTest
class SocialAccountApiTest {

    private static final String RETURN_URL = "bampl://profile";

    @Autowired
    MockMvc mockMvc;

    @Autowired
    ObjectMapper objectMapper;

    @Autowired
    UserRepository userRepository;

    @Autowired
    TokenService tokenService;

    @MockitoBean
    SocialClients socialClients;

    private final SocialClient kakao = mock(SocialClient.class);

    @BeforeEach
    void setUp() {
        given(socialClients.get(SocialProvider.KAKAO)).willReturn(kakao);
        given(kakao.authorizeUrl(anyString())).willAnswer(call -> "https://kauth.kakao.com/oauth/authorize?state=" + call.getArgument(0));
    }

    @Test
    void 로그인한_회원은_소셜_계정을_연결하고_그_소셜로_같은_계정에_로그인한다() throws Exception {
        User user = userRepository.save(User.withPassword("mina@bampl.kr", "hash"));
        profileIs("kakao-1");

        connect(token(user), ticket())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.providers[0]").value("KAKAO"));

        postJson("/api/auth/social/exchange", "{\"ticket\":\"" + ticket() + "\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.id").value(user.getId()));
    }

    @Test
    void 다른_회원에_연결된_소셜_계정은_연결하지_않는다() throws Exception {
        userRepository.save(User.withSocial(null, SocialProvider.KAKAO, "kakao-1"));
        User me = userRepository.save(User.withPassword("mina@bampl.kr", "hash"));
        profileIs("kakao-1");

        connect(token(me), ticket())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("SOCIAL_ALREADY_LINKED"));
    }

    @Test
    void 같은_제공자가_이미_연결돼_있으면_다른_계정으로_바꾸지_않는다() throws Exception {
        User me = userRepository.save(User.withPassword("mina@bampl.kr", "hash"));
        me.linkSocial(SocialProvider.KAKAO, "kakao-1");
        userRepository.save(me);
        profileIs("kakao-2");

        connect(token(me), ticket())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("SOCIAL_PROVIDER_CONNECTED"));
    }

    @Test
    void 연결을_해제하면_목록에서_빠진다() throws Exception {
        User me = User.withPassword("mina@bampl.kr", "hash");
        me.linkSocial(SocialProvider.KAKAO, "kakao-1");
        me = userRepository.save(me);

        mockMvc.perform(delete("/api/me/social/kakao").header("Authorization", "Bearer " + token(me)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.providers").isEmpty());
    }

    @Test
    void 하나뿐인_로그인_방법은_해제하지_않는다() throws Exception {
        User me = userRepository.save(User.withSocial(null, SocialProvider.KAKAO, "kakao-1"));

        mockMvc.perform(delete("/api/me/social/kakao").header("Authorization", "Bearer " + token(me)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("LAST_LOGIN_METHOD"));
        mockMvc.perform(get("/api/me").header("Authorization", "Bearer " + token(me)))
                .andExpect(jsonPath("$.providers[0]").value("KAKAO"));
    }

    @Test
    void 로그인하지_않으면_401() throws Exception {
        postJson("/api/me/social", "{\"ticket\":\"x\"}").andExpect(status().isUnauthorized());
    }

    private ResultActions connect(String token, String ticket) throws Exception {
        return mockMvc.perform(post("/api/me/social").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content("{\"ticket\":\"" + ticket + "\"}"));
    }

    private void profileIs(String providerUserId) {
        given(kakao.fetchProfile(anyString(), anyString()))
                .willReturn(new SocialProfile(SocialProvider.KAKAO, providerUserId, null));
    }

    private String token(User user) {
        return tokenService.issue(user).accessToken();
    }

    /** 시작 → 콜백까지 거쳐 앱 주소로 받은 일회용 코드 */
    private String ticket() throws Exception {
        String startBody = postJson("/api/auth/social/kakao/start", "{\"returnUrl\":\"" + RETURN_URL + "\"}")
                .andReturn().getResponse().getContentAsString();
        String url = objectMapper.readTree(startBody).get("url").asText();
        String state = UriComponentsBuilder.fromUriString(url).build().getQueryParams().getFirst("state");
        String location = mockMvc.perform(get("/api/auth/social/kakao/callback").param("state", state).param("code", "abc"))
                .andReturn().getResponse().getHeader("Location");
        assertThat(location).startsWith(RETURN_URL + "#ticket=");
        return location.substring((RETURN_URL + "#ticket=").length());
    }

    private ResultActions postJson(String url, String json) throws Exception {
        return mockMvc.perform(post(url).contentType(MediaType.APPLICATION_JSON).content(json));
    }
}
