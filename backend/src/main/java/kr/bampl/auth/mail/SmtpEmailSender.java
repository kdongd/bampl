package kr.bampl.auth.mail;

import kr.bampl.auth.service.EmailCodeService;
import kr.bampl.global.exception.BusinessException;
import kr.bampl.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;

/** 확인 코드를 SMTP 메일 서버(운영: AWS SES)로 보낸다. 보내지 못하면 503 EMAIL_SEND_FAILED */
@Slf4j
@RequiredArgsConstructor
public class SmtpEmailSender implements EmailSender {

    private final JavaMailSender mailSender;
    /** 보내는 사람 (예: 밤플 &lt;no-reply@bampl.kr&gt;) */
    private final String from;

    @Override
    public void sendCode(String email, String purposeLabel, String code) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(email);
        message.setSubject("[밤플] " + purposeLabel + " 확인 코드 " + code);
        message.setText("""
                밤플 %s 확인 코드입니다.

                %s

                %d분 안에 입력해 주세요.
                직접 요청하지 않았다면 이 메일은 무시해도 됩니다.
                """.formatted(purposeLabel, code, EmailCodeService.VALID_FOR.toMinutes()));
        try {
            mailSender.send(message);
        } catch (MailException e) {
            log.warn("확인 코드 메일 발송 실패: {}", e.getMessage());
            throw new BusinessException(ErrorCode.EMAIL_SEND_FAILED);
        }
    }
}
