package kr.bampl.auth.social;

import java.net.URI;
import java.util.List;
import java.util.Set;
import kr.bampl.global.exception.BusinessException;
import kr.bampl.global.security.AuthProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * 소셜 로그인을 마치고 돌아갈 앱 주소가 우리 앱인지 확인한다.
 * 아무 주소나 받으면 일회용 코드가 남의 사이트로 새어 나갈 수 있다.
 * 허용: 앱 주소(bampl://, Expo Go의 exp://) · 설정에 적은 웹 주소
 */
@Component
@RequiredArgsConstructor
public class ReturnUrls {

    private static final Set<String> APP_SCHEMES = Set.of("bampl", "exp", "exps");

    private final AuthProperties authProperties;

    public String validate(String returnUrl) {
        URI uri;
        try {
            uri = URI.create(returnUrl);
        } catch (IllegalArgumentException e) {
            throw BusinessException.invalidInput("returnUrl", "형식이 올바르지 않습니다.", "Invalid format.");
        }
        String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase();
        if (APP_SCHEMES.contains(scheme)) {
            return returnUrl;
        }
        String origin = scheme + "://" + uri.getAuthority();
        List<String> allowed = authProperties.webOrigins() == null ? List.of() : authProperties.webOrigins();
        if (uri.getAuthority() != null && allowed.contains(origin)) {
            return returnUrl;
        }
        throw BusinessException.invalidInput("returnUrl", "돌아갈 수 없는 주소입니다.", "This return address isn't allowed.");
    }

    /** 돌아갈 주소 뒤에 결과를 붙인다. # 뒤에 두어 웹 서버 기록에 남지 않게 한다. */
    public static String withFragment(String returnUrl, String fragment) {
        int hash = returnUrl.indexOf('#');
        String base = hash < 0 ? returnUrl : returnUrl.substring(0, hash);
        return base + "#" + fragment;
    }
}
