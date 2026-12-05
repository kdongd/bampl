package kr.bampl.auth.social;

import kr.bampl.user.entity.SocialProvider;

/** 제공자 하나 (구글 · 카카오 · 네이버). 응답 모양만 다르고 하는 일은 같다. */
public interface SocialClient {

    SocialProvider provider();

    /** 제공자 로그인 화면 주소 */
    String authorizeUrl(String state);

    /** 콜백으로 받은 인가 코드로 회원 정보를 받아 온다. 실패하면 SOCIAL_LOGIN_FAILED */
    SocialProfile fetchProfile(String code, String state);
}
