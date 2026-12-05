package kr.bampl.auth.social;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import kr.bampl.global.security.Hashes;
import kr.bampl.user.entity.SocialProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * 소셜 로그인 중간 상태를 잠깐 기억한다. 몇 분이면 끝나는 일이라 DB 대신 서버 메모리에 둔다.
 * (서버가 한 대라서 충분하다. 여러 대가 되면 DB나 공용 캐시로 옮긴다.)
 *
 * state  : 로그인 시작 ~ 콜백 (10분). 제공자에서 돌아온 요청이 우리가 보낸 것인지 확인한다.
 * ticket : 콜백 ~ 앱이 토큰으로 바꾸기 (5분). 앱 주소에 실어 보내는 일회용 코드.
 */
@Component
@RequiredArgsConstructor
public class SocialLoginStore {

    static final Duration STATE_TTL = Duration.ofMinutes(10);
    static final Duration TICKET_TTL = Duration.ofMinutes(5);

    /** 같은 이메일 연결에서 비밀번호를 이만큼 틀리면 처음부터 다시 */
    public static final int MAX_PASSWORD_TRIES = 5;

    private final Clock clock;
    private final Map<String, Attempt> attempts = new ConcurrentHashMap<>();
    private final Map<String, Ticket> tickets = new ConcurrentHashMap<>();

    /** 로그인 시작 */
    public record Attempt(SocialProvider provider, String returnUrl, Instant expiresAt) {
    }

    /** 제공자에게서 회원 정보를 받은 뒤 */
    public static final class Ticket {

        private final SocialProfile profile;
        private final Instant expiresAt;
        private int passwordTries;

        Ticket(SocialProfile profile, Instant expiresAt) {
            this.profile = profile;
            this.expiresAt = expiresAt;
        }

        public SocialProfile profile() {
            return profile;
        }

        /** 비밀번호를 틀렸다 — 더 시도할 수 있으면 true */
        boolean failPassword() {
            passwordTries++;
            return passwordTries < MAX_PASSWORD_TRIES;
        }
    }

    public String startAttempt(SocialProvider provider, String returnUrl) {
        clean();
        String state = Hashes.randomToken();
        attempts.put(state, new Attempt(provider, returnUrl, clock.instant().plus(STATE_TTL)));
        return state;
    }

    /** 콜백에서 한 번만 꺼낼 수 있다 */
    public Optional<Attempt> takeAttempt(String state, SocialProvider provider) {
        if (state == null) {
            return Optional.empty();
        }
        return Optional.ofNullable(attempts.remove(state))
                .filter(attempt -> attempt.provider() == provider)
                .filter(attempt -> clock.instant().isBefore(attempt.expiresAt()));
    }

    public String issueTicket(SocialProfile profile) {
        clean();
        String ticket = Hashes.randomToken();
        tickets.put(ticket, new Ticket(profile, clock.instant().plus(TICKET_TTL)));
        return ticket;
    }

    public Optional<Ticket> findTicket(String ticket) {
        return Optional.ofNullable(tickets.get(ticket)).filter(found -> clock.instant().isBefore(found.expiresAt));
    }

    public void removeTicket(String ticket) {
        tickets.remove(ticket);
    }

    /** 비밀번호를 틀렸을 때. 너무 많이 틀리면 코드를 버린다. */
    public void failPassword(String ticket) {
        Ticket found = tickets.get(ticket);
        if (found != null && !found.failPassword()) {
            tickets.remove(ticket);
        }
    }

    private void clean() {
        Instant now = clock.instant();
        attempts.values().removeIf(attempt -> !now.isBefore(attempt.expiresAt()));
        tickets.values().removeIf(ticket -> !now.isBefore(ticket.expiresAt));
    }
}
