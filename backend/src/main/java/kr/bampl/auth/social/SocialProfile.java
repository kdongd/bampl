package kr.bampl.auth.social;

import kr.bampl.user.entity.SocialProvider;

/**
 * 제공자에게서 받은 회원 정보.
 *
 * @param email         제공자가 확인을 마친 이메일만. 확인되지 않았거나 주지 않으면 null
 */
public record SocialProfile(SocialProvider provider, String providerUserId, String email) {
}
