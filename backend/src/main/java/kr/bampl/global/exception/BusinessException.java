package kr.bampl.global.exception;

import java.util.List;
import kr.bampl.global.exception.ErrorResponse.FieldError;
import kr.bampl.global.i18n.Language;
import lombok.Getter;

/**
 * 서비스 규칙에 어긋날 때 던진다. GlobalExceptionHandler가 ErrorResponse로 바꿔 응답한다.
 */
@Getter
public class BusinessException extends RuntimeException {

    private final ErrorCode errorCode;
    private final List<FieldError> errors;

    public BusinessException(ErrorCode errorCode) {
        this(errorCode, List.of());
    }

    public BusinessException(ErrorCode errorCode, List<FieldError> errors) {
        super(errorCode.getMessage());
        this.errorCode = errorCode;
        this.errors = errors;
    }

    /**
     * DB를 봐야 알 수 있는 입력 오류 (예: 없는 동네 번호) — 어떤 값이 잘못됐는지 함께 알려 준다.
     * 이유는 요청 언어에 맞춰 한국어 · 영어 중 하나를 보낸다.
     */
    public static BusinessException invalidInput(String field, String korean, String english) {
        return new BusinessException(ErrorCode.INVALID_INPUT, List.of(new FieldError(field, Language.pick(korean, english))));
    }
}
