package kr.bampl.user.dto;

import java.util.List;
import kr.bampl.user.entity.SocialProvider;
import kr.bampl.user.entity.User;
import kr.bampl.user.entity.UserRole;

/**
 * 내 정보.
 *
 * @param nickname        닉네임 (정하지 않았으면 null)
 * @param profileImageUrl 프로필 사진 주소 (올리지 않았으면 null)
 * @param providers   연결된 소셜 로그인 (예: ["KAKAO"])
 * @param hasPassword 이메일 비밀번호가 있는지 (소셜로만 가입했으면 false)
 */
public record MeResponse(Long id, String email, String nickname, String profileImageUrl,
                         List<SocialProvider> providers, boolean hasPassword, UserRole role) {

    /** @param profileImageUrl 저장 위치를 주소로 바꾼 값 (StorageUrls) */
    public static MeResponse of(User user, String profileImageUrl) {
        return new MeResponse(user.getId(), user.getEmail(), user.getNickname(), profileImageUrl,
                user.getProviders(), user.hasPassword(), user.getRole());
    }
}
