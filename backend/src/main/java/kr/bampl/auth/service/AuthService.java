package kr.bampl.auth.service;

import java.util.Locale;
import kr.bampl.auth.dto.AuthRequests.LoginRequest;
import kr.bampl.auth.dto.AuthRequests.PasswordResetRequest;
import kr.bampl.auth.dto.AuthRequests.SignupRequest;
import kr.bampl.auth.dto.LoginResponse;
import kr.bampl.auth.entity.EmailCodePurpose;
import kr.bampl.global.exception.BusinessException;
import kr.bampl.global.exception.ErrorCode;
import kr.bampl.user.entity.User;
import kr.bampl.user.repository.UserRepository;
import kr.bampl.user.service.MeMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** 이메일 가입 · 로그인 · 비밀번호 찾기 */
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final EmailCodeService emailCodeService;
    private final TokenService tokenService;
    private final PasswordEncoder passwordEncoder;
    private final MeMapper meMapper;

    /** 이메일은 앞뒤 공백을 지우고 소문자로 맞춰 저장 · 비교한다 */
    public static String normalize(String email) {
        return email.strip().toLowerCase(Locale.ROOT);
    }

    /**
     * 이메일 가입: 메일 확인 코드가 맞으면 회원을 만들고 바로 로그인한다.
     * 코드를 틀린 횟수는 실패해도 남아야 하므로 BusinessException으로는 되돌리지 않는다 (코드 확인이 첫 저장).
     */
    @Transactional(noRollbackFor = BusinessException.class)
    public LoginResponse signup(SignupRequest request) {
        String email = normalize(request.email());
        if (userRepository.existsByEmail(email)) {
            throw new BusinessException(ErrorCode.EMAIL_DUPLICATED);
        }
        emailCodeService.verify(email, EmailCodePurpose.SIGNUP, request.code());

        User user = userRepository.save(User.withPassword(email, passwordEncoder.encode(request.password())));
        return LoginResponse.of(tokenService.issue(user), meMapper.toResponse(user));
    }

    @Transactional
    public LoginResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(normalize(request.email()))
                .filter(found -> found.hasPassword() && passwordEncoder.matches(request.password(), found.getPasswordHash()))
                .orElseThrow(() -> new BusinessException(ErrorCode.LOGIN_FAILED));
        return LoginResponse.of(tokenService.issue(user), meMapper.toResponse(user));
    }

    /**
     * 비밀번호 찾기: 코드가 맞으면 새 비밀번호로 바꾸고, 다른 기기는 모두 로그아웃한다.
     * 소셜로만 가입한 회원도 이 방법으로 비밀번호를 만들 수 있다.
     */
    @Transactional(noRollbackFor = BusinessException.class)
    public void resetPassword(PasswordResetRequest request) {
        String email = normalize(request.email());
        emailCodeService.verify(email, EmailCodePurpose.PASSWORD_RESET, request.code());

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new BusinessException(ErrorCode.EMAIL_CODE_INVALID));
        user.changePassword(passwordEncoder.encode(request.newPassword()));
        tokenService.revokeAll(user.getId());
    }
}
