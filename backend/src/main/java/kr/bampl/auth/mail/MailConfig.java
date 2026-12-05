package kr.bampl.auth.mail;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.mail.javamail.JavaMailSender;

/**
 * 메일 서버 주소(spring.mail.host)가 있으면 스프링이 JavaMailSender를 만들어 주고, 그때만 실제로 보낸다.
 * 로컬 · 테스트처럼 주소가 없으면 서버 로그에 코드를 찍는다.
 */
@Configuration
public class MailConfig {

    @Bean
    EmailSender emailSender(ObjectProvider<JavaMailSender> mailSender, @Value("${bampl.mail.from}") String from) {
        JavaMailSender smtp = mailSender.getIfAvailable();
        return smtp == null ? new LogEmailSender() : new SmtpEmailSender(smtp, from);
    }
}
