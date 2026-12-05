package kr.bampl.global.security;

import java.time.Duration;
import java.util.List;
import java.util.Map;
import kr.bampl.user.entity.SocialProvider;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * 로그인 설정 (bampl.auth).
 *
 * @param tokenSecret     접근 토큰 서명 키 (32자 이상). 운영은 환경 변수로만
 * @param accessTokenTtl  접근 토큰 유효 시간
 * @param refreshTokenTtl 로그인 유지 토큰 유효 시간
 * @param serverUrl       소셜 제공자가 돌려보낼 이 서버의 주소 (콜백 주소를 만든다)
 * @param webOrigins      소셜 로그인 후 돌아갈 수 있는 웹 주소 (앱 주소 bampl:// · exp://는 항상 허용)
 * @param social          제공자별 앱 키
 */
@ConfigurationProperties("bampl.auth")
public record AuthProperties(
        String tokenSecret,
        Duration accessTokenTtl,
        Duration refreshTokenTtl,
        String serverUrl,
        List<String> webOrigins,
        Map<SocialProvider, Client> social) {

    public record Client(String clientId, String clientSecret) {

        public boolean isConfigured() {
            return clientId != null && !clientId.isBlank() && clientSecret != null && !clientSecret.isBlank();
        }
    }

    public Client client(SocialProvider provider) {
        return social == null ? null : social.get(provider);
    }

    /** 제공자가 로그인 후 돌려보내는 주소 — 제공자 콘솔에 이 주소를 등록해야 한다 */
    public String callbackUrl(SocialProvider provider) {
        return serverUrl + "/api/auth/social/" + provider.path() + "/callback";
    }
}
