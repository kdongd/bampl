package kr.bampl.user.entity;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import kr.bampl.global.entity.BaseTimeEntity;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 회원. 이메일 가입이면 비밀번호가 있고, 소셜로만 가입했으면 비밀번호가 비어 있다.
 */
@Entity
@Table(name = "users")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class User extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true)
    private String email;

    private String passwordHash;

    /** 닉네임 (정하지 않았으면 null) */
    @Column(length = 12)
    private String nickname;

    /** 프로필 사진의 저장 위치 (올리지 않았으면 null) */
    @Column(length = 300)
    private String profileImageKey;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private UserRole role;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private UserStatus status;

    private Instant withdrawnAt;

    @OneToMany(mappedBy = "user", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<UserSocialAccount> socialAccounts = new ArrayList<>();

    /** 이메일 가입 */
    public static User withPassword(String email, String passwordHash) {
        User user = create(email);
        user.passwordHash = passwordHash;
        return user;
    }

    /** 소셜로 처음 가입 */
    public static User withSocial(String email, SocialProvider provider, String providerUserId) {
        User user = create(email);
        user.linkSocial(provider, providerUserId);
        return user;
    }

    private static User create(String email) {
        User user = new User();
        user.email = email;
        user.role = UserRole.USER;
        user.status = UserStatus.ACTIVE;
        return user;
    }

    public void linkSocial(SocialProvider provider, String providerUserId) {
        socialAccounts.add(UserSocialAccount.create(this, provider, providerUserId));
    }

    /** 소셜 연결 해제. 연결돼 있지 않으면 아무 일도 없다 */
    public void unlinkSocial(SocialProvider provider) {
        socialAccounts.removeIf(account -> account.getProvider() == provider);
    }

    public boolean hasProvider(SocialProvider provider) {
        return socialAccounts.stream().anyMatch(account -> account.getProvider() == provider);
    }

    /** 이 로그인 방법을 빼면 로그인할 길이 없는지 (비밀번호 없이 소셜 하나만 남음) */
    public boolean isOnlyLoginMethod(SocialProvider provider) {
        return !hasPassword() && socialAccounts.size() == 1 && hasProvider(provider);
    }

    public void changePassword(String passwordHash) {
        this.passwordHash = passwordHash;
    }

    public void changeNickname(String nickname) {
        this.nickname = nickname;
    }

    public boolean hasPassword() {
        return passwordHash != null;
    }

    public boolean isActive() {
        return status == UserStatus.ACTIVE;
    }

    public List<SocialProvider> getProviders() {
        return socialAccounts.stream().map(UserSocialAccount::getProvider).sorted().toList();
    }

    /** 프로필 사진을 바꾸거나(위치) 지운다(null) */
    public void changeProfileImage(String key) {
        profileImageKey = key;
    }

    /** 탈퇴: 개인정보(이메일 · 비밀번호 · 닉네임 · 프로필 사진 · 소셜 연결)를 지우고 상태만 남긴다. 같은 이메일로 다시 가입할 수 있다. */
    public void withdraw(Instant now) {
        status = UserStatus.WITHDRAWN;
        withdrawnAt = now;
        email = null;
        passwordHash = null;
        nickname = null;
        profileImageKey = null;
        socialAccounts.clear();
    }
}
