package kr.bampl.global.security;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import org.springframework.security.core.annotation.AuthenticationPrincipal;

/**
 * 누구나 볼 수 있는 API에서 로그인했으면 회원 번호(Long), 아니면 null이 들어온다.
 * 예: 매장 목록에 내 세이브 표시. 토큰을 보냈는데 틀렸으면 401이다.
 */
@Target(ElementType.PARAMETER)
@Retention(RetentionPolicy.RUNTIME)
@AuthenticationPrincipal(expression =
        "#this instanceof T(org.springframework.security.oauth2.jwt.Jwt) ? T(java.lang.Long).valueOf(subject) : null")
public @interface OptionalUser {
}
