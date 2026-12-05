package kr.bampl.auth.social;

import com.fasterxml.jackson.databind.JsonNode;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.stream.Collectors;
import kr.bampl.global.exception.BusinessException;
import kr.bampl.global.exception.ErrorCode;
import kr.bampl.global.security.AuthProperties;
import kr.bampl.user.entity.SocialProvider;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/**
 * 구글 · 카카오 · 네이버 로그인. 세 곳 모두 같은 순서다:
 * 로그인 화면 주소 → (콜백) 인가 코드로 접근 토큰 받기 → 접근 토큰으로 회원 정보 받기.
 */
@Slf4j
public final class OAuthClients {

    private OAuthClients() {
    }

    /** 세 제공자가 같이 쓰는 부분 */
    abstract static class Base implements SocialClient {

        protected final AuthProperties authProperties;
        protected final RestClient restClient;

        Base(AuthProperties authProperties, RestClient.Builder builder) {
            this.authProperties = authProperties;
            this.restClient = builder.build();
        }

        protected AuthProperties.Client keys() {
            return authProperties.client(provider());
        }

        protected String callbackUrl() {
            return authProperties.callbackUrl(provider());
        }

        protected static String query(Map<String, String> params) {
            return params.entrySet().stream()
                    .map(e -> e.getKey() + "=" + URLEncoder.encode(e.getValue(), StandardCharsets.UTF_8))
                    .collect(Collectors.joining("&"));
        }

        /** 인가 코드 → 제공자 접근 토큰 */
        protected String exchangeCode(String tokenUrl, MultiValueMap<String, String> form) {
            try {
                JsonNode body = restClient.post().uri(tokenUrl)
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .body(form)
                        .retrieve()
                        .body(JsonNode.class);
                String token = body == null ? null : body.path("access_token").asText(null);
                if (token == null) {
                    throw new BusinessException(ErrorCode.SOCIAL_LOGIN_FAILED);
                }
                return token;
            } catch (RestClientException e) {
                log.warn("{} 토큰 받기 실패: {}", provider(), e.getMessage());
                throw new BusinessException(ErrorCode.SOCIAL_LOGIN_FAILED);
            }
        }

        /** 제공자 접근 토큰 → 회원 정보 JSON */
        protected JsonNode fetchJson(String url, String accessToken) {
            try {
                JsonNode body = restClient.get().uri(url)
                        .header("Authorization", "Bearer " + accessToken)
                        .retrieve()
                        .body(JsonNode.class);
                if (body == null) {
                    throw new BusinessException(ErrorCode.SOCIAL_LOGIN_FAILED);
                }
                return body;
            } catch (RestClientException e) {
                log.warn("{} 회원 정보 받기 실패: {}", provider(), e.getMessage());
                throw new BusinessException(ErrorCode.SOCIAL_LOGIN_FAILED);
            }
        }

        protected MultiValueMap<String, String> tokenForm(String code) {
            MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
            form.add("grant_type", "authorization_code");
            form.add("client_id", keys().clientId());
            form.add("client_secret", keys().clientSecret());
            form.add("redirect_uri", callbackUrl());
            form.add("code", code);
            return form;
        }

        protected static String textOrNull(JsonNode node) {
            return node.isMissingNode() || node.isNull() || node.asText().isBlank() ? null : node.asText();
        }
    }

    @Component
    static class Google extends Base {

        Google(AuthProperties authProperties, RestClient.Builder builder) {
            super(authProperties, builder);
        }

        @Override
        public SocialProvider provider() {
            return SocialProvider.GOOGLE;
        }

        @Override
        public String authorizeUrl(String state) {
            return "https://accounts.google.com/o/oauth2/v2/auth?" + query(Map.of(
                    "client_id", keys().clientId(),
                    "redirect_uri", callbackUrl(),
                    "response_type", "code",
                    "scope", "openid email",
                    "state", state));
        }

        @Override
        public SocialProfile fetchProfile(String code, String state) {
            String token = exchangeCode("https://oauth2.googleapis.com/token", tokenForm(code));
            JsonNode me = fetchJson("https://openidconnect.googleapis.com/v1/userinfo", token);
            boolean verified = me.path("email_verified").asBoolean(false);
            return new SocialProfile(provider(), me.path("sub").asText(),
                    verified ? textOrNull(me.path("email")) : null);
        }
    }

    @Component
    static class Kakao extends Base {

        Kakao(AuthProperties authProperties, RestClient.Builder builder) {
            super(authProperties, builder);
        }

        @Override
        public SocialProvider provider() {
            return SocialProvider.KAKAO;
        }

        @Override
        public String authorizeUrl(String state) {
            return "https://kauth.kakao.com/oauth/authorize?" + query(Map.of(
                    "client_id", keys().clientId(),
                    "redirect_uri", callbackUrl(),
                    "response_type", "code",
                    "state", state));
        }

        @Override
        public SocialProfile fetchProfile(String code, String state) {
            String token = exchangeCode("https://kauth.kakao.com/oauth/token", tokenForm(code));
            JsonNode me = fetchJson("https://kapi.kakao.com/v2/user/me", token);
            JsonNode account = me.path("kakao_account");
            boolean verified = account.path("is_email_verified").asBoolean(false)
                    && account.path("is_email_valid").asBoolean(false);
            return new SocialProfile(provider(), me.path("id").asText(),
                    verified ? textOrNull(account.path("email")) : null);
        }
    }

    @Component
    static class Naver extends Base {

        Naver(AuthProperties authProperties, RestClient.Builder builder) {
            super(authProperties, builder);
        }

        @Override
        public SocialProvider provider() {
            return SocialProvider.NAVER;
        }

        @Override
        public String authorizeUrl(String state) {
            return "https://nid.naver.com/oauth2.0/authorize?" + query(Map.of(
                    "client_id", keys().clientId(),
                    "redirect_uri", callbackUrl(),
                    "response_type", "code",
                    "state", state));
        }

        @Override
        public SocialProfile fetchProfile(String code, String state) {
            MultiValueMap<String, String> form = tokenForm(code);
            form.add("state", state);
            String token = exchangeCode("https://nid.naver.com/oauth2.0/token", form);
            JsonNode me = fetchJson("https://openapi.naver.com/v1/nid/me", token).path("response");
            // 네이버는 본인 확인을 마친 계정의 이메일만 준다
            return new SocialProfile(provider(), me.path("id").asText(), textOrNull(me.path("email")));
        }
    }
}
