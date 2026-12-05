package kr.bampl.global.exception;

import kr.bampl.global.i18n.Language;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

/**
 * 서비스에서 돌려주는 에러 목록. 새 에러는 여기에 한국어 · 영어 설명과 함께 추가한다.
 */
@Getter
@RequiredArgsConstructor
public enum ErrorCode {

    // 공통
    INVALID_INPUT(HttpStatus.BAD_REQUEST, "요청 값이 올바르지 않습니다.",
            "Invalid request."),

    // 매장
    VENUE_NOT_FOUND(HttpStatus.NOT_FOUND, "매장을 찾을 수 없습니다.",
            "Place not found."),

    // 로그인 · 회원
    EMAIL_DUPLICATED(HttpStatus.CONFLICT, "이미 가입된 이메일입니다.",
            "This email is already registered."),
    LOGIN_FAILED(HttpStatus.UNAUTHORIZED, "이메일 또는 비밀번호가 맞지 않습니다.",
            "Incorrect email or password."),
    UNAUTHORIZED(HttpStatus.UNAUTHORIZED, "로그인이 필요합니다.",
            "Please log in."),
    FORBIDDEN(HttpStatus.FORBIDDEN, "권한이 없습니다.",
            "You don't have permission."),
    LINK_REQUIRED(HttpStatus.CONFLICT, "같은 이메일로 가입한 계정이 있습니다. 비밀번호를 입력하면 연결됩니다.",
            "An account with this email already exists. Enter its password to link them."),
    EMAIL_CODE_INVALID(HttpStatus.BAD_REQUEST, "확인 코드가 맞지 않거나 만료되었습니다.",
            "The code is wrong or has expired."),
    TOO_MANY_REQUESTS(HttpStatus.TOO_MANY_REQUESTS, "잠시 후 다시 시도해 주세요.",
            "Please try again in a moment."),
    SOCIAL_LOGIN_FAILED(HttpStatus.BAD_GATEWAY, "소셜 로그인에 실패했습니다. 다시 시도해 주세요.",
            "Social login failed. Please try again."),
    SOCIAL_LOGIN_UNAVAILABLE(HttpStatus.SERVICE_UNAVAILABLE, "지금은 이 방법으로 로그인할 수 없습니다.",
            "This login method isn't available right now."),
    EMAIL_SEND_FAILED(HttpStatus.SERVICE_UNAVAILABLE, "메일을 보내지 못했습니다. 잠시 후 다시 시도해 주세요.",
            "We couldn't send the email. Please try again in a moment."),
    USER_NOT_FOUND(HttpStatus.NOT_FOUND, "회원을 찾을 수 없습니다.",
            "User not found."),
    SOCIAL_ALREADY_LINKED(HttpStatus.CONFLICT, "이 소셜 계정은 다른 밤플 계정에 연결되어 있습니다.",
            "This social account is linked to another Bampl account."),
    SOCIAL_PROVIDER_CONNECTED(HttpStatus.CONFLICT, "이미 연결된 로그인 방법입니다. 해제한 뒤 다시 연결해 주세요.",
            "This login method is already connected. Disconnect it first, then connect again."),
    LAST_LOGIN_METHOD(HttpStatus.CONFLICT, "하나뿐인 로그인 방법은 해제할 수 없습니다.",
            "You can't disconnect your only login method."),

    // 행사
    EVENT_NOT_FOUND(HttpStatus.NOT_FOUND, "행사를 찾을 수 없습니다.",
            "Event not found."),

    // 리뷰
    REVIEW_NOT_FOUND(HttpStatus.NOT_FOUND, "리뷰를 찾을 수 없습니다.",
            "Review not found."),

    // 사진
    IMAGE_INVALID(HttpStatus.BAD_REQUEST, "JPEG · PNG · WebP 사진만 올릴 수 있습니다.",
            "Only JPEG, PNG and WebP photos can be uploaded."),
    IMAGE_TOO_LARGE(HttpStatus.PAYLOAD_TOO_LARGE, "사진은 5MB 이하만 올릴 수 있습니다.",
            "Photos must be 5MB or smaller."),
    STORAGE_UNAVAILABLE(HttpStatus.SERVICE_UNAVAILABLE, "지금은 사진을 올릴 수 없습니다.",
            "Photos can't be uploaded right now.");

    private final HttpStatus status;
    private final String korean;
    private final String english;

    /** 요청 언어(Accept-Language)에 맞춘 설명 */
    public String getMessage() {
        return Language.pick(korean, english);
    }
}
