package kr.bampl.global.exception;

import java.util.List;
import java.util.stream.Stream;
import kr.bampl.global.exception.ErrorResponse.FieldError;
import kr.bampl.global.i18n.Language;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.BindException;
import org.springframework.validation.method.ParameterErrors;
import org.springframework.validation.method.ParameterValidationResult;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;

/**
 * 컨트롤러에서 나온 예외를 ErrorResponse 모양으로 바꿔 응답한다.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<ErrorResponse> handleBusiness(BusinessException e) {
        return toResponse(e.getErrorCode(), e.getErrors());
    }

    /** 검색 조건처럼 객체로 받은 값이 검증에 실패했을 때 */
    @ExceptionHandler(BindException.class)
    public ResponseEntity<ErrorResponse> handleBind(BindException e) {
        List<FieldError> errors = e.getFieldErrors().stream()
                .map(error -> new FieldError(error.getField(), error.getDefaultMessage()))
                .toList();
        return toResponse(ErrorCode.INVALID_INPUT, errors);
    }

    /**
     * 컨트롤러 메서드 파라미터 검증에 실패했을 때 (예: size=101)
     * 객체로 받은 값(검색 조건 등)은 그 안의 필드 이름으로, 나머지는 파라미터 이름으로 알려 준다.
     */
    @ExceptionHandler(HandlerMethodValidationException.class)
    public ResponseEntity<ErrorResponse> handleMethodValidation(HandlerMethodValidationException e) {
        List<FieldError> errors = e.getParameterValidationResults().stream()
                .flatMap(this::toFieldErrors)
                .toList();
        return toResponse(ErrorCode.INVALID_INPUT, errors);
    }

    /** 숫자 자리에 글자가 오는 것처럼 타입이 맞지 않을 때 (예: /api/venues/abc) */
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ErrorResponse> handleTypeMismatch(MethodArgumentTypeMismatchException e) {
        return toResponse(ErrorCode.INVALID_INPUT, List.of(new FieldError(e.getName(),
                Language.pick("형식이 올바르지 않습니다.", "Invalid format."))));
    }

    /** 올린 파일이 spring.servlet.multipart.max-file-size보다 클 때 */
    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ErrorResponse> handleTooLarge(MaxUploadSizeExceededException e) {
        return toResponse(ErrorCode.IMAGE_TOO_LARGE, List.of());
    }

    /** 파일 칸(예: image)을 빼고 보냈을 때 */
    @ExceptionHandler(MissingServletRequestPartException.class)
    public ResponseEntity<ErrorResponse> handleMissingPart(MissingServletRequestPartException e) {
        return toResponse(ErrorCode.INVALID_INPUT, List.of(new FieldError(e.getRequestPartName(),
                Language.pick("파일이 필요합니다.", "A file is required."))));
    }

    private Stream<FieldError> toFieldErrors(ParameterValidationResult result) {
        if (result instanceof ParameterErrors parameterErrors) {
            return parameterErrors.getFieldErrors().stream()
                    .map(error -> new FieldError(error.getField(), error.getDefaultMessage()));
        }
        String parameterName = result.getMethodParameter().getParameterName();
        return result.getResolvableErrors().stream()
                .map(error -> new FieldError(parameterName, error.getDefaultMessage()));
    }

    private ResponseEntity<ErrorResponse> toResponse(ErrorCode errorCode, List<FieldError> errors) {
        return ResponseEntity.status(errorCode.getStatus()).body(ErrorResponse.of(errorCode, errors));
    }
}
