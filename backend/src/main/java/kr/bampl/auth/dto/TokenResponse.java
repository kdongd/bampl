package kr.bampl.auth.dto;

/** 접근 토큰 + 로그인 유지 토큰 */
public record TokenResponse(String accessToken, String refreshToken) {
}
