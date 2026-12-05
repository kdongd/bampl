package kr.bampl.auth.mail;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

import kr.bampl.global.exception.BusinessException;
import kr.bampl.global.exception.ErrorCode;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;

class EmailSenderTest {

    private final ApplicationContextRunner context = new ApplicationContextRunner()
            .withUserConfiguration(MailConfig.class)
            .withPropertyValues("bampl.mail.from=밤플 <no-reply@bampl.kr>");

    @Test
    void 메일_서버가_없으면_로그로_대신한다() {
        context.run(app -> assertThat(app.getBean(EmailSender.class)).isInstanceOf(LogEmailSender.class));
    }

    @Test
    void 메일_서버가_있으면_SMTP로_보낸다() {
        context.withBean(JavaMailSender.class, () -> mock(JavaMailSender.class))
                .run(app -> assertThat(app.getBean(EmailSender.class)).isInstanceOf(SmtpEmailSender.class));
    }

    @Test
    void 확인_코드_메일은_제목과_본문에_코드와_유효_시간을_담는다() {
        JavaMailSender mailSender = mock(JavaMailSender.class);

        new SmtpEmailSender(mailSender, "밤플 <no-reply@bampl.kr>").sendCode("mina@bampl.kr", "가입", "123456");

        ArgumentCaptor<SimpleMailMessage> sent = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender).send(sent.capture());
        assertThat(sent.getValue().getFrom()).isEqualTo("밤플 <no-reply@bampl.kr>");
        assertThat(sent.getValue().getTo()).containsExactly("mina@bampl.kr");
        assertThat(sent.getValue().getSubject()).isEqualTo("[밤플] 가입 확인 코드 123456");
        assertThat(sent.getValue().getText()).contains("123456", "10분 안에");
    }

    @Test
    void 메일을_보내지_못하면_EMAIL_SEND_FAILED() {
        JavaMailSender mailSender = mock(JavaMailSender.class);
        doThrow(new MailSendException("연결 실패")).when(mailSender).send(any(SimpleMailMessage.class));

        assertThatThrownBy(() -> new SmtpEmailSender(mailSender, "밤플 <no-reply@bampl.kr>")
                .sendCode("mina@bampl.kr", "가입", "123456"))
                .isInstanceOf(BusinessException.class)
                .extracting("errorCode").isEqualTo(ErrorCode.EMAIL_SEND_FAILED);
    }
}
