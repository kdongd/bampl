package kr.bampl.auth.mail;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/** 메일 대신 서버 로그에 코드를 찍는다 (로컬에서 가입 · 비밀번호 찾기 확인용) */
@Slf4j
@Component
public class LogEmailSender implements EmailSender {

    @Override
    public void sendCode(String email, String purposeLabel, String code) {
        log.info("[메일] {} {} 확인 코드: {}", email, purposeLabel, code);
    }
}
