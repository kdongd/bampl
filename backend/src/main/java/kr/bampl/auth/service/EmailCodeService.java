package kr.bampl.auth.service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import kr.bampl.auth.entity.EmailCode;
import kr.bampl.auth.entity.EmailCodePurpose;
import kr.bampl.auth.mail.EmailSender;
import kr.bampl.auth.repository.EmailCodeRepository;
import kr.bampl.global.exception.BusinessException;
import kr.bampl.global.exception.ErrorCode;
import kr.bampl.global.security.Hashes;
import kr.bampl.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 메일 확인 코드: 6자리 숫자, 10분 유효, 5번 틀리면 다시 받기, 다시 받기는 1분에 한 번.
 */
@Service
@RequiredArgsConstructor
public class EmailCodeService {

    public static final Duration VALID_FOR = Duration.ofMinutes(10);
    static final Duration RESEND_AFTER = Duration.ofMinutes(1);

    private final EmailCodeRepository emailCodeRepository;
    private final UserRepository userRepository;
    private final EmailSender emailSender;
    private final Clock clock;

    /**
     * 코드를 보낸다.
     * 가입: 이미 가입된 이메일이면 409. 비밀번호 찾기: 없는 이메일이어도 똑같이 성공으로 답한다 (가입 여부를 알려 주지 않음).
     */
    @Transactional
    public void send(String email, EmailCodePurpose purpose) {
        Instant now = clock.instant();
        boolean registered = userRepository.existsByEmail(email);
        if (purpose == EmailCodePurpose.SIGNUP && registered) {
            throw new BusinessException(ErrorCode.EMAIL_DUPLICATED);
        }
        emailCodeRepository.findFirstByEmailAndPurposeOrderByCreatedAtDescIdDesc(email, purpose)
                .filter(last -> now.isBefore(last.getCreatedAt().plus(RESEND_AFTER)))
                .ifPresent(last -> {
                    throw new BusinessException(ErrorCode.TOO_MANY_REQUESTS);
                });
        if (purpose == EmailCodePurpose.PASSWORD_RESET && !registered) {
            return;
        }

        String code = Hashes.randomDigits();
        emailCodeRepository.save(EmailCode.create(email, purpose, Hashes.sha256(code), now, now.plus(VALID_FOR)));
        emailSender.sendCode(email, purpose == EmailCodePurpose.SIGNUP ? "가입" : "비밀번호 찾기", code);
    }

    /**
     * 코드가 맞는지 확인하고, 맞으면 다시 못 쓰게 지운다.
     * 틀린 횟수는 확인이 실패해도 남아야 하므로 따로 저장한다.
     */
    @Transactional(noRollbackFor = BusinessException.class)
    public void verify(String email, EmailCodePurpose purpose, String code) {
        Instant now = clock.instant();
        EmailCode saved = emailCodeRepository.findFirstByEmailAndPurposeOrderByCreatedAtDescIdDesc(email, purpose)
                .filter(found -> found.isUsable(now))
                .orElseThrow(() -> new BusinessException(ErrorCode.EMAIL_CODE_INVALID));

        if (!saved.getCodeHash().equals(Hashes.sha256(code))) {
            saved.fail();
            throw new BusinessException(ErrorCode.EMAIL_CODE_INVALID);
        }
        emailCodeRepository.deleteAllByEmailAndPurpose(email, purpose);
    }
}
