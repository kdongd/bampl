package kr.bampl.auth.mail;

/**
 * 메일 보내기. 메일 서버(spring.mail.host)를 정했으면 SMTP로 보내고, 아니면 로그로 대신한다 ({@link MailConfig}).
 */
public interface EmailSender {

    void sendCode(String email, String purposeLabel, String code);
}
