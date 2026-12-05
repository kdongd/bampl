package kr.bampl.event.service;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;
import kr.bampl.event.dto.EventDetailResponse;
import kr.bampl.event.dto.EventDetailResponse.Session;
import kr.bampl.event.dto.EventListResponse;
import kr.bampl.event.dto.EventOccurrenceResponse;
import kr.bampl.event.dto.EventPlaceResponse;
import kr.bampl.event.dto.EventSearchCondition;
import kr.bampl.event.entity.Event;
import kr.bampl.event.entity.EventSave.EventSaveId;
import kr.bampl.event.entity.EventSchedule;
import kr.bampl.event.entity.EventSchedule.Occurrence;
import kr.bampl.event.repository.EventRepository;
import kr.bampl.event.repository.EventSaveRepository;
import kr.bampl.global.exception.BusinessException;
import kr.bampl.global.exception.ErrorCode;
import kr.bampl.global.storage.StorageUrls;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 손님용 행사 조회. 반복 행사는 요청한 날짜 범위 안에서 회차로 펼쳐 보여 준다.
 * 회차를 DB에 만들어 두지 않으므로 범위 안 행사를 모두 불러와 펼친 뒤 정렬 · 페이지를 나눈다.
 * (한 달 안 공개 행사 수가 많지 않아서 충분하다. 많아지면 회차 테이블을 둔다.)
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class EventService {

    static final int DEFAULT_DAYS = 7;
    static final int MAX_DAYS = 31;
    static final int THIS_WEEK_SIZE = 10;
    static final int DETAIL_SESSIONS = 8;

    /** 회차 순서: 시작 시각, 같으면 행사 번호 */
    private static final Comparator<Occurrence> ORDER =
            Comparator.comparing(Occurrence::startsAt).thenComparing(occurrence -> occurrence.event().getId());

    private final EventRepository eventRepository;
    private final EventSaveRepository eventSaveRepository;
    private final StorageUrls storageUrls;
    private final Clock clock;

    public EventListResponse getEvents(EventSearchCondition condition, String cursor, int size) {
        LocalDate today = LocalDate.now(clock);
        LocalDate from = condition.from() == null ? today : condition.from();
        LocalDate to = condition.to() == null ? from.plusDays(DEFAULT_DAYS - 1) : condition.to();
        if (to.isBefore(from)) {
            throw BusinessException.invalidInput("to", "from보다 앞설 수 없습니다.", "Must not be before from.");
        }
        if (ChronoUnit.DAYS.between(from, to) >= MAX_DAYS) {
            throw BusinessException.invalidInput("to", "날짜 범위는 최대 " + MAX_DAYS + "일입니다.",
                    "The date range can be at most " + MAX_DAYS + " days.");
        }
        EventCursor after = cursor == null ? null : decode(cursor);

        List<Occurrence> occurrences = upcoming(from, to, condition).stream()
                .filter(occurrence -> after == null || after.isBefore(occurrence))
                .toList();
        List<Occurrence> page = occurrences.stream().limit(size).toList();
        String nextCursor = occurrences.size() > size ? EventCursor.of(page.getLast()).encode() : null;
        return new EventListResponse(page.stream().map(this::toResponse).toList(), nextCursor);
    }

    /** 홈 "이번 주 행사": 오늘부터 7일, 가까운 순 10개 */
    public List<EventOccurrenceResponse> getThisWeek() {
        LocalDate today = LocalDate.now(clock);
        return upcoming(today, today.plusDays(DEFAULT_DAYS - 1), new EventSearchCondition(null, null, null, null)).stream()
                .limit(THIS_WEEK_SIZE)
                .map(this::toResponse)
                .toList();
    }

    /** userId: 로그인했으면 내 저장 여부를 같이 준다 (없으면 null) */
    public EventDetailResponse getEvent(Long eventId, Long userId) {
        Event event = eventRepository.findById(eventId)
                .filter(Event::isPublished)
                .orElseThrow(() -> new BusinessException(ErrorCode.EVENT_NOT_FOUND));
        ZoneId zone = clock.getZone();
        Instant now = clock.instant();
        LocalDate today = LocalDate.now(clock);

        // 어제 시작해 아직 열리고 있는 밤샘 회차부터
        List<Session> sessions = EventSchedule.between(event, today.minusDays(1), today.plusDays(120), zone).stream()
                .filter(occurrence -> occurrence.endsAt().isAfter(now))
                .limit(DETAIL_SESSIONS)
                .map(occurrence -> new Session(
                        occurrence.startsAt().atZone(zone).toOffsetDateTime(),
                        occurrence.endsAt().atZone(zone).toOffsetDateTime()))
                .toList();

        return new EventDetailResponse(
                event.getId(),
                event.getTitle(),
                event.getCategory(),
                event.getCategory().getLabel(),
                event.getPosterKey() == null ? null : storageUrls.toUrl(event.getPosterKey()),
                event.getBookingUrl(),
                EventPlaceResponse.from(event),
                sessions,
                event.getWeekdays().stream().sorted().toList(),
                event.getRepeatUntil(),
                userId != null && eventSaveRepository.existsById(new EventSaveId(userId, eventId)));
    }

    /** 범위 안 회차 중 아직 끝나지 않은 것, 가까운 순 */
    private List<Occurrence> upcoming(LocalDate from, LocalDate to, EventSearchCondition condition) {
        ZoneId zone = clock.getZone();
        Instant now = clock.instant();
        return eventRepository.findCandidates(
                        from.atStartOfDay(zone).toInstant(),
                        to.plusDays(1).atStartOfDay(zone).toInstant(),
                        from,
                        condition.category(),
                        condition.neighborhoodId())
                .stream()
                .flatMap(event -> EventSchedule.between(event, from, to, zone).stream())
                .filter(occurrence -> occurrence.endsAt().isAfter(now))
                .sorted(ORDER)
                .toList();
    }

    private EventOccurrenceResponse toResponse(Occurrence occurrence) {
        return EventOccurrenceResponse.of(occurrence, clock.getZone(), storageUrls);
    }

    private static EventCursor decode(String cursor) {
        try {
            return EventCursor.decode(cursor);
        } catch (IllegalArgumentException e) {
            throw BusinessException.invalidInput("cursor", "올바르지 않은 커서입니다.", "Invalid cursor.");
        }
    }

    /** 마지막으로 본 회차. "1765450800_12"처럼 시작 시각(초)과 행사 번호를 글자로 주고받는다 */
    record EventCursor(long startsAtSecond, long eventId) {

        static EventCursor of(Occurrence occurrence) {
            return new EventCursor(occurrence.startsAt().getEpochSecond(), occurrence.event().getId());
        }

        String encode() {
            return startsAtSecond + "_" + eventId;
        }

        static EventCursor decode(String text) {
            String[] parts = text.split("_");
            if (parts.length != 2) {
                throw new IllegalArgumentException(text);
            }
            return new EventCursor(Long.parseLong(parts[0]), Long.parseLong(parts[1]));
        }

        boolean isBefore(Occurrence occurrence) {
            long second = occurrence.startsAt().getEpochSecond();
            return second > startsAtSecond || (second == startsAtSecond && occurrence.event().getId() > eventId);
        }
    }
}
