package kr.bampl.global.exception;

import lombok.Getter;

/**
 * 서비스 규칙에 어긋날 때 던진다. GlobalExceptionHandler가 ErrorResponse로 바꿔 응답한다.
 */
@Getter
public class BusinessException extends RuntimeException {

    private final ErrorCode errorCode;

    public BusinessException(ErrorCode errorCode) {
        super(errorCode.getMessage());
        this.errorCode = errorCode;
    }
}
