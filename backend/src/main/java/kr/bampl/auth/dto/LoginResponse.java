package kr.bampl.auth.dto;

import kr.bampl.user.dto.MeResponse;

/** 로그인 성공: 토큰 두 개와 내 정보 */
public record LoginResponse(String accessToken, String refreshToken, MeResponse user) {

    public static LoginResponse of(TokenResponse tokens, MeResponse user) {
        return new LoginResponse(tokens.accessToken(), tokens.refreshToken(), user);
    }
}
