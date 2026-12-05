package kr.bampl.auth.service;

import java.time.Clock;
import java.time.Instant;
import kr.bampl.auth.dto.TokenResponse;
import kr.bampl.auth.entity.RefreshToken;
import kr.bampl.auth.repository.RefreshTokenRepository;
import kr.bampl.global.exception.BusinessException;
import kr.bampl.global.exception.ErrorCode;
import kr.bampl.global.security.AuthProperties;
import kr.bampl.global.security.Hashes;
import kr.bampl.user.entity.User;
import lombok.RequiredArgsConstructor;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 토큰 두 가지를 만든다.
 * 접근 토큰: 30분짜리 JWT, 서버가 DB를 보지 않고 서명만 확인한다.
 * 로그인 유지 토큰: 14일, DB에 해시로 저장 — 쓸 때마다 새로 바꾸고 예전 것은 바로 못 쓴다.
 */
@Service
@RequiredArgsConstructor
public class TokenService {

    public static final String ROLE_CLAIM = "role";

    private final JwtEncoder jwtEncoder;
    private final RefreshTokenRepository refreshTokenRepository;
    private final AuthProperties authProperties;
    private final Clock clock;

    @Transactional
    public TokenResponse issue(User user) {
        Instant now = clock.instant();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .subject(String.valueOf(user.getId()))
                .claim(ROLE_CLAIM, user.getRole().name())
                .issuedAt(now)
                .expiresAt(now.plus(authProperties.accessTokenTtl()))
                .build();
        String accessToken = jwtEncoder.encode(
                JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();

        String refreshToken = Hashes.randomToken();
        refreshTokenRepository.save(RefreshToken.create(
                user, Hashes.sha256(refreshToken), now.plus(authProperties.refreshTokenTtl())));
        return new TokenResponse(accessToken, refreshToken);
    }

    /** 로그인 유지 토큰으로 새 토큰 두 개를 받는다. 쓴 토큰은 지운다. */
    @Transactional
    public TokenResponse refresh(String refreshToken) {
        RefreshToken saved = refreshTokenRepository.findByTokenHash(Hashes.sha256(refreshToken))
                .orElseThrow(() -> new BusinessException(ErrorCode.UNAUTHORIZED));
        refreshTokenRepository.delete(saved);
        if (saved.isExpired(clock.instant()) || !saved.getUser().isActive()) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
        return issue(saved.getUser());
    }

    /** 이 기기만 로그아웃. 남의 토큰이거나 이미 지운 토큰이어도 조용히 넘어간다. */
    @Transactional
    public void revoke(Long userId, String refreshToken) {
        refreshTokenRepository.findByTokenHash(Hashes.sha256(refreshToken))
                .filter(saved -> saved.getUser().getId().equals(userId))
                .ifPresent(refreshTokenRepository::delete);
    }

    @Transactional
    public void revokeAll(Long userId) {
        refreshTokenRepository.deleteAllByUserId(userId);
    }
}
