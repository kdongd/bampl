package kr.bampl.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import kr.bampl.auth.entity.EmailCodePurpose;

/**
 * 로그인 API 요청 모양. 이메일은 서비스에서 앞뒤 공백을 지우고 소문자로 맞춘다.
 * 검증 메시지는 messages.properties(한국어) · messages_en.properties(영어)에 있다.
 */
public final class AuthRequests {

    /** 비밀번호 규칙: 8자 이상, 영문과 숫자를 모두 포함 */
    static final String PASSWORD_PATTERN = "^(?=.*[A-Za-z])(?=.*\\d).{8,64}$";
    static final String PASSWORD_MESSAGE = "{validation.password}";
    static final String CODE_MESSAGE = "{validation.email-code}";

    private AuthRequests() {
    }

    public record EmailCodeRequest(
            @NotBlank @Email @Size(max = 254) String email,
            @NotNull EmailCodePurpose purpose) {
    }

    public record SignupRequest(
            @NotBlank @Email @Size(max = 254) String email,
            @NotBlank @Pattern(regexp = PASSWORD_PATTERN, message = PASSWORD_MESSAGE) String password,
            @NotBlank @Pattern(regexp = "^\\d{6}$", message = CODE_MESSAGE) String code) {
    }

    public record LoginRequest(@NotBlank String email, @NotBlank String password) {
    }

    public record PasswordResetRequest(
            @NotBlank @Email String email,
            @NotBlank @Pattern(regexp = "^\\d{6}$", message = CODE_MESSAGE) String code,
            @NotBlank @Pattern(regexp = PASSWORD_PATTERN, message = PASSWORD_MESSAGE) String newPassword) {
    }

    public record RefreshRequest(@NotBlank String refreshToken) {
    }

    public record LogoutRequest(@NotBlank String refreshToken) {
    }

    /** 소셜 로그인 시작: 로그인을 마치면 돌아갈 앱 주소 */
    public record SocialStartRequest(@NotBlank @Size(max = 500) String returnUrl) {
    }

    /** 소셜 로그인 마치기: 앱으로 돌아올 때 받은 일회용 코드 */
    public record SocialExchangeRequest(@NotBlank String ticket) {
    }

    /** 같은 이메일 계정 연결: 일회용 코드 + 그 계정의 비밀번호 */
    public record SocialLinkRequest(@NotBlank String ticket, @NotBlank String password) {
    }
}
