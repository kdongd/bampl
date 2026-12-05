package kr.bampl.auth.mail;

/**
 * 메일 보내기. 로컬 · 테스트는 로그로 대신하고, 운영 발송 서비스는 첫 배포 때 이 자리에 끼운다.
 */
public interface EmailSender {

    void sendCode(String email, String purposeLabel, String code);
}
