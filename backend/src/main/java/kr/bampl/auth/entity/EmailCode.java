package kr.bampl.auth.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** 메일로 보낸 6자리 확인 코드. 코드 대신 해시만 저장한다. */
@Entity
@Table(name = "email_codes")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class EmailCode {

    /** 이만큼 틀리면 코드를 다시 받아야 한다 */
    public static final int MAX_FAILURES = 5;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String email;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private EmailCodePurpose purpose;

    @Column(nullable = false, length = 64)
    private String codeHash;

    @Column(nullable = false)
    private Instant expiresAt;

    @Column(nullable = false)
    private int failedCount;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    public static EmailCode create(String email, EmailCodePurpose purpose, String codeHash, Instant now, Instant expiresAt) {
        EmailCode code = new EmailCode();
        code.email = email;
        code.purpose = purpose;
        code.codeHash = codeHash;
        code.createdAt = now;
        code.expiresAt = expiresAt;
        return code;
    }

    /** 아직 쓸 수 있는지 (만료 전 · 5번 넘게 틀리지 않음) */
    public boolean isUsable(Instant now) {
        return now.isBefore(expiresAt) && failedCount < MAX_FAILURES;
    }

    public void fail() {
        failedCount++;
    }
}
