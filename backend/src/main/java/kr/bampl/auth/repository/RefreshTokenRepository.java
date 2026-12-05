package kr.bampl.auth.repository;

import java.util.Optional;
import kr.bampl.auth.entity.RefreshToken;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, Long> {

    Optional<RefreshToken> findByTokenHash(String tokenHash);

    /** 다른 기기까지 모두 로그아웃 (비밀번호 변경 · 탈퇴) */
    @Modifying
    @Query("delete from RefreshToken token where token.user.id = :userId")
    void deleteAllByUserId(Long userId);
}
