package kr.bampl.global.exception;

import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

/**
 * 서비스에서 돌려주는 에러 목록. 새 에러는 여기에 추가한다.
 */
@Getter
@RequiredArgsConstructor
public enum ErrorCode {

    // 공통
    INVALID_INPUT(HttpStatus.BAD_REQUEST, "요청 값이 올바르지 않습니다."),

    // 매장
    VENUE_NOT_FOUND(HttpStatus.NOT_FOUND, "매장을 찾을 수 없습니다.");

    private final HttpStatus status;
    private final String message;
}
