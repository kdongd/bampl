package kr.bampl.user.entity;

import java.util.Arrays;
import java.util.Optional;

/** 소셜 로그인 제공자 */
public enum SocialProvider {
    GOOGLE,
    KAKAO,
    NAVER;

    /** 주소에 쓰는 소문자 이름(google)으로 찾는다 */
    public static Optional<SocialProvider> fromPath(String value) {
        return Arrays.stream(values()).filter(provider -> provider.name().equalsIgnoreCase(value)).findFirst();
    }

    public String path() {
        return name().toLowerCase();
    }
}
