package kr.bampl.auth.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.Map;
import kr.bampl.auth.dto.AuthRequests.EmailCodeRequest;
import kr.bampl.auth.dto.AuthRequests.LoginRequest;
import kr.bampl.auth.dto.AuthRequests.LogoutRequest;
import kr.bampl.auth.dto.AuthRequests.PasswordResetRequest;
import kr.bampl.auth.dto.AuthRequests.RefreshRequest;
import kr.bampl.auth.dto.AuthRequests.SignupRequest;
import kr.bampl.auth.dto.AuthRequests.SocialExchangeRequest;
import kr.bampl.auth.dto.AuthRequests.SocialLinkRequest;
import kr.bampl.auth.dto.AuthRequests.SocialStartRequest;
import kr.bampl.auth.dto.LoginResponse;
import kr.bampl.auth.dto.TokenResponse;
import kr.bampl.auth.service.AuthService;
import kr.bampl.auth.service.EmailCodeService;
import kr.bampl.auth.service.SocialLoginService;
import kr.bampl.auth.service.TokenService;
import kr.bampl.global.exception.BusinessException;
import kr.bampl.global.i18n.Language;
import kr.bampl.global.security.CurrentUser;
import kr.bampl.user.entity.SocialProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "로그인", description = "이메일 · 소셜 로그인, 토큰, 비밀번호 찾기")
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final EmailCodeService emailCodeService;
    private final TokenService tokenService;
    private final SocialLoginService socialLoginService;

    @Operation(summary = "메일 확인 코드 보내기", description = "가입(SIGNUP) · 비밀번호 찾기(PASSWORD_RESET). 다시 받기는 1분에 한 번")
    @PostMapping("/email-codes")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void sendEmailCode(@Valid @RequestBody EmailCodeRequest request) {
        emailCodeService.send(AuthService.normalize(request.email()), request.purpose());
    }

    @Operation(summary = "이메일 가입", description = "확인 코드가 맞으면 가입하고 바로 로그인")
    @PostMapping("/signup")
    @ResponseStatus(HttpStatus.CREATED)
    public LoginResponse signup(@Valid @RequestBody SignupRequest request) {
        return authService.signup(request);
    }

    @Operation(summary = "이메일 로그인")
    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @Operation(summary = "비밀번호 찾기", description = "확인 코드 + 새 비밀번호. 바꾸면 다른 기기는 모두 로그아웃")
    @PostMapping("/password/reset")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void resetPassword(@Valid @RequestBody PasswordResetRequest request) {
        authService.resetPassword(request);
    }

    @Operation(summary = "토큰 다시 받기", description = "로그인 유지 토큰은 한 번 쓰면 새 것으로 바뀐다")
    @PostMapping("/refresh")
    public TokenResponse refresh(@Valid @RequestBody RefreshRequest request) {
        return tokenService.refresh(request.refreshToken());
    }

    @Operation(summary = "로그아웃", description = "이 기기의 로그인 유지 토큰을 지운다")
    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(@CurrentUser Long userId, @Valid @RequestBody LogoutRequest request) {
        tokenService.revoke(userId, request.refreshToken());
    }

    @Operation(summary = "소셜 로그인 시작", description = "제공자 로그인 화면 주소를 준다. returnUrl은 로그인 후 돌아갈 앱 주소")
    @PostMapping("/social/{provider}/start")
    public Map<String, String> startSocial(@PathVariable String provider, @Valid @RequestBody SocialStartRequest request) {
        return Map.of("url", socialLoginService.start(toProvider(provider), request.returnUrl()));
    }

    @Operation(summary = "소셜 제공자 콜백", description = "제공자가 부른다. 앱 주소#ticket=… 으로 돌려보낸다")
    @GetMapping("/social/{provider}/callback")
    public ResponseEntity<String> socialCallback(
            @PathVariable String provider,
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String code,
            @RequestParam(required = false) String error) {
        return socialLoginService.callback(toProvider(provider), state, code, error)
                .map(location -> ResponseEntity.status(HttpStatus.SEE_OTHER).location(URI.create(location)).<String>build())
                .orElseGet(() -> ResponseEntity.badRequest()
                        .contentType(new MediaType(MediaType.TEXT_PLAIN, java.nio.charset.StandardCharsets.UTF_8))
                        .body(Language.pick("로그인 시간이 지났어요. 앱에서 다시 시도해 주세요.",
                                "Login timed out. Please try again in the app.")));
    }

    @Operation(summary = "소셜 로그인 마치기", description = "일회용 코드 → 토큰. 같은 이메일 회원이 있으면 409 LINK_REQUIRED")
    @PostMapping("/social/exchange")
    public LoginResponse exchangeSocial(@Valid @RequestBody SocialExchangeRequest request) {
        return socialLoginService.exchange(request.ticket());
    }

    @Operation(summary = "같은 이메일 계정 연결", description = "그 계정의 비밀번호를 한 번 확인하고 소셜 계정을 연결한 뒤 로그인")
    @PostMapping("/social/link")
    public LoginResponse linkSocial(@Valid @RequestBody SocialLinkRequest request) {
        return socialLoginService.link(request.ticket(), request.password());
    }

    static SocialProvider toProvider(String value) {
        return SocialProvider.fromPath(value)
                .orElseThrow(() -> BusinessException.invalidInput("provider", "google · kakao · naver 중 하나여야 합니다.",
                        "Must be one of google, kakao or naver."));
    }
}
