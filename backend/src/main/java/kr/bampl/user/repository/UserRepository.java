package kr.bampl.user.repository;

import java.util.Optional;
import kr.bampl.user.entity.SocialProvider;
import kr.bampl.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface UserRepository extends JpaRepository<User, Long> {

    /** 탈퇴한 회원은 이메일을 지우므로, 이메일로 찾으면 살아 있는 회원만 나온다 */
    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    @Query("""
            select account.user from UserSocialAccount account
            where account.provider = :provider and account.providerUserId = :providerUserId
            """)
    Optional<User> findBySocialAccount(SocialProvider provider, String providerUserId);
}
