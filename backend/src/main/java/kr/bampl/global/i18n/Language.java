package kr.bampl.global.i18n;

import java.util.List;
import java.util.Locale;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import org.springframework.web.servlet.LocaleResolver;
import org.springframework.web.servlet.i18n.AcceptHeaderLocaleResolver;

/**
 * 응답 글자 언어. 앱이 보내는 Accept-Language로 정하고, 없거나 한국어 · 영어가 아니면 한국어.
 * 매장 · 행사 내용은 바꾸지 않고, 업종 · 태그 · 에러 메시지 같은 고정 글자만 바꾼다.
 */
public final class Language {

    private static final AcceptHeaderLocaleResolver RESOLVER = new AcceptHeaderLocaleResolver();

    static {
        RESOLVER.setSupportedLocales(List.of(Locale.KOREAN, Locale.ENGLISH));
        RESOLVER.setDefaultLocale(Locale.KOREAN);
    }

    private Language() {
    }

    /** 입력 검증 메시지(messages.properties)도 같은 기준으로 고르도록 스프링에 넘긴다 */
    static LocaleResolver resolver() {
        return RESOLVER;
    }

    /** 지금 요청이 영어를 원하는지. 요청 밖(스케줄러 등)에서는 한국어 */
    public static boolean english() {
        return RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attributes
                && RESOLVER.resolveLocale(attributes.getRequest()).getLanguage().equals("en");
    }

    public static String pick(String korean, String english) {
        return english() ? english : korean;
    }
}
