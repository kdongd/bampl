package kr.bampl.auth.service;

import java.util.List;
import java.util.Optional;
import kr.bampl.auth.dto.LoginResponse;
import kr.bampl.auth.social.ReturnUrls;
import kr.bampl.auth.social.SocialClients;
import kr.bampl.auth.social.SocialLoginStore;
import kr.bampl.auth.social.SocialLoginStore.Attempt;
import kr.bampl.auth.social.SocialProfile;
import kr.bampl.global.exception.BusinessException;
import kr.bampl.global.exception.ErrorCode;
import kr.bampl.global.exception.ErrorResponse.FieldError;
import kr.bampl.user.entity.SocialProvider;
import kr.bampl.user.dto.MeResponse;
import kr.bampl.user.entity.User;
import kr.bampl.user.repository.UserRepository;
import kr.bampl.user.service.MeMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 소셜 로그인.
 * 1. start: 제공자 로그인 화면 주소를 준다
 * 2. callback: 제공자가 돌려보내면 회원 정보를 받아 일회용 코드를 만들고 앱 주소로 보낸다
 * 3. exchange: 앱이 일회용 코드를 토큰으로 바꾼다 — 같은 이메일 회원이 있으면 LINK_REQUIRED
 * 4. link: 그 회원의 비밀번호를 한 번 확인하고 소셜 계정을 연결한다
 * 로그인한 회원은 1~2를 거친 일회용 코드로 connect(소셜 연결), disconnect로 해제한다.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class SocialLoginService {

    private final SocialClients socialClients;
    private final SocialLoginStore store;
    private final ReturnUrls returnUrls;
    private final UserRepository userRepository;
    private final TokenService tokenService;
    private final PasswordEncoder passwordEncoder;
    private final MeMapper meMapper;

    public String start(SocialProvider provider, String returnUrl) {
        String state = store.startAttempt(provider, returnUrls.validate(returnUrl));
        return socialClients.get(provider).authorizeUrl(state);
    }

    /**
     * 제공자 콜백. 성공하면 "돌아갈 주소#ticket=…", 취소 · 실패면 "돌아갈 주소#error=…".
     * state를 모르면(만료 · 위조) 돌아갈 주소도 알 수 없으므로 빈 Optional.
     */
    public Optional<String> callback(SocialProvider provider, String state, String code, String error) {
        Optional<Attempt> attempt = store.takeAttempt(state, provider);
        if (attempt.isEmpty()) {
            return Optional.empty();
        }
        String returnUrl = attempt.get().returnUrl();
        if (error != null || code == null) {
            return Optional.of(ReturnUrls.withFragment(returnUrl, "error=cancelled"));
        }
        try {
            SocialProfile profile = socialClients.get(provider).fetchProfile(code, state);
            return Optional.of(ReturnUrls.withFragment(returnUrl, "ticket=" + store.issueTicket(profile)));
        } catch (BusinessException e) {
            return Optional.of(ReturnUrls.withFragment(returnUrl, "error=failed"));
        }
    }

    @Transactional
    public LoginResponse exchange(String ticket) {
        SocialProfile profile = profileOf(ticket);

        Optional<User> linked = userRepository.findBySocialAccount(profile.provider(), profile.providerUserId())
                .filter(User::isActive);
        if (linked.isPresent()) {
            store.removeTicket(ticket);
            return login(linked.get());
        }

        // 확인된 이메일이 기존 회원과 같으면, 그 회원의 비밀번호를 한 번 확인한 뒤 연결한다
        Optional<User> sameEmail = Optional.ofNullable(profile.email()).flatMap(userRepository::findByEmail);
        if (sameEmail.isPresent()) {
            if (sameEmail.get().hasPassword()) {
                throw new BusinessException(ErrorCode.LINK_REQUIRED, List.of(new FieldError("email", profile.email())));
            }
            // 비밀번호가 없는 회원(다른 소셜로만 가입) — 확인된 같은 이메일이므로 바로 연결한다
            sameEmail.get().linkSocial(profile.provider(), profile.providerUserId());
            store.removeTicket(ticket);
            return login(sameEmail.get());
        }

        User user = userRepository.save(User.withSocial(profile.email(), profile.provider(), profile.providerUserId()));
        store.removeTicket(ticket);
        return login(user);
    }

    /** 같은 이메일 계정 연결: 비밀번호가 맞으면 소셜 계정을 붙이고 로그인. 5번 틀리면 처음부터 다시. */
    @Transactional
    public LoginResponse link(String ticket, String password) {
        SocialProfile profile = profileOf(ticket);
        User user = Optional.ofNullable(profile.email())
                .flatMap(userRepository::findByEmail)
                .orElseThrow(() -> new BusinessException(ErrorCode.EMAIL_CODE_INVALID));

        if (!user.hasPassword() || !passwordEncoder.matches(password, user.getPasswordHash())) {
            store.failPassword(ticket);
            throw new BusinessException(ErrorCode.LOGIN_FAILED);
        }
        user.linkSocial(profile.provider(), profile.providerUserId());
        store.removeTicket(ticket);
        return login(user);
    }

    /**
     * 로그인한 회원에게 소셜 계정을 붙인다 (프로필 관리 > 연결된 계정).
     * 그 소셜 계정이 다른 회원 것이거나, 같은 제공자가 이미 연결돼 있으면 409.
     */
    @Transactional
    public MeResponse connect(Long userId, String ticket) {
        SocialProfile profile = profileOf(ticket);
        User user = activeUser(userId);

        Optional<User> owner = userRepository.findBySocialAccount(profile.provider(), profile.providerUserId());
        if (owner.isPresent()) {
            if (!owner.get().getId().equals(userId)) {
                throw new BusinessException(ErrorCode.SOCIAL_ALREADY_LINKED);
            }
            store.removeTicket(ticket);
            return meMapper.toResponse(user);
        }
        if (user.hasProvider(profile.provider())) {
            throw new BusinessException(ErrorCode.SOCIAL_PROVIDER_CONNECTED);
        }
        user.linkSocial(profile.provider(), profile.providerUserId());
        store.removeTicket(ticket);
        return meMapper.toResponse(user);
    }

    /** 소셜 연결 해제. 비밀번호가 없고 이것 하나만 남았으면 로그인할 수 없게 되므로 막는다. */
    @Transactional
    public MeResponse disconnect(Long userId, SocialProvider provider) {
        User user = activeUser(userId);
        if (user.isOnlyLoginMethod(provider)) {
            throw new BusinessException(ErrorCode.LAST_LOGIN_METHOD);
        }
        user.unlinkSocial(provider);
        return meMapper.toResponse(user);
    }

    private User activeUser(Long userId) {
        return userRepository.findById(userId)
                .filter(User::isActive)
                .orElseThrow(() -> new BusinessException(ErrorCode.UNAUTHORIZED));
    }

    private SocialProfile profileOf(String ticket) {
        return store.findTicket(ticket)
                .map(SocialLoginStore.Ticket::profile)
                .orElseThrow(() -> new BusinessException(ErrorCode.UNAUTHORIZED));
    }

    private LoginResponse login(User user) {
        return LoginResponse.of(tokenService.issue(user), meMapper.toResponse(user));
    }
}
