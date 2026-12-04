package kr.bampl.global.exception;

import java.util.List;

/**
 * 모든 에러 응답의 공통 모양.
 *
 * @param code    에러 이름 (예: VENUE_NOT_FOUND)
 * @param message 사람이 읽는 설명
 * @param errors  잘못된 입력 값 목록 (입력 오류일 때만)
 */
public record ErrorResponse(String code, String message, List<FieldError> errors) {

    public record FieldError(String field, String reason) {
    }

    public static ErrorResponse of(ErrorCode errorCode) {
        return new ErrorResponse(errorCode.name(), errorCode.getMessage(), List.of());
    }

    public static ErrorResponse of(ErrorCode errorCode, List<FieldError> errors) {
        return new ErrorResponse(errorCode.name(), errorCode.getMessage(), errors);
    }
}
