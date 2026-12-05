package kr.bampl.event.service;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import kr.bampl.event.dto.SavedEventResponse;
import kr.bampl.event.entity.Event;
import kr.bampl.event.entity.EventSave;
import kr.bampl.event.entity.EventSave.EventSaveId;
import kr.bampl.event.entity.EventSchedule;
import kr.bampl.event.entity.EventSchedule.Occurrence;
import kr.bampl.event.repository.EventRepository;
import kr.bampl.event.repository.EventSaveRepository;
import kr.bampl.global.exception.BusinessException;
import kr.bampl.global.exception.ErrorCode;
import kr.bampl.global.storage.StorageUrls;
import kr.bampl.user.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** 행사 저장 · 저장 취소 · 내가 저장한 행사. 같은 요청을 두 번 보내도 결과가 같다 */
@Service
@RequiredArgsConstructor
@Transactional
public class EventSaveService {

    /** 다음 회차를 이만큼 앞까지 찾는다 (행사 상세의 다가오는 회차와 같은 범위) */
    static final int NEXT_DAYS = 120;

    private final EventSaveRepository eventSaveRepository;
    private final EventRepository eventRepository;
    private final UserService userService;
    private final StorageUrls storageUrls;
    private final Clock clock;

    public void save(Long userId, Long eventId) {
        userService.getActiveUser(userId);
        Event event = eventRepository.findById(eventId)
                .filter(Event::isPublished)
                .orElseThrow(() -> new BusinessException(ErrorCode.EVENT_NOT_FOUND));
        if (!eventSaveRepository.existsById(new EventSaveId(userId, eventId))) {
            eventSaveRepository.save(EventSave.of(userId, event));
        }
    }

    public void unsave(Long userId, Long eventId) {
        eventSaveRepository.findById(new EventSaveId(userId, eventId)).ifPresent(eventSaveRepository::delete);
    }

    @Transactional(readOnly = true)
    public boolean isSaved(Long userId, Long eventId) {
        return userId != null && eventSaveRepository.existsById(new EventSaveId(userId, eventId));
    }

    /** 내가 저장한 행사: 다가오는 행사는 가까운 순, 그 뒤에 끝난 행사는 최근에 끝난 순 */
    @Transactional(readOnly = true)
    public List<SavedEventResponse> getMine(Long userId) {
        ZoneId zone = clock.getZone();
        return eventSaveRepository.findMine(userId).stream()
                .map(save -> card(save.getEvent(), zone))
                .sorted(Comparator.comparing(SavedEventResponse::ended)
                        .thenComparing((a, b) -> a.ended()
                                ? b.startsAt().compareTo(a.startsAt())
                                : a.startsAt().compareTo(b.startsAt())))
                .toList();
    }

    private SavedEventResponse card(Event event, ZoneId zone) {
        Instant now = clock.instant();
        LocalDate today = LocalDate.now(clock);

        // 어제 시작해 아직 열리고 있는 밤샘 회차부터
        Optional<Occurrence> next = EventSchedule.between(event, today.minusDays(1), today.plusDays(NEXT_DAYS), zone).stream()
                .filter(occurrence -> occurrence.endsAt().isAfter(now))
                .findFirst();
        if (next.isPresent()) {
            return SavedEventResponse.of(next.get(), false, zone, storageUrls);
        }
        if (event.getStartsAt().isAfter(now)) {
            // 첫 회가 아주 먼 행사
            return SavedEventResponse.of(new Occurrence(event, event.getStartsAt(), event.getEndsAt()), false, zone, storageUrls);
        }
        LocalDate firstDate = event.getStartsAt().atZone(zone).toLocalDate();
        Occurrence last = EventSchedule.between(event, firstDate, today, zone).stream()
                .filter(occurrence -> !occurrence.endsAt().isAfter(now))
                .reduce((before, after) -> after)
                .orElse(new Occurrence(event, event.getStartsAt(), event.getEndsAt()));
        return SavedEventResponse.of(last, true, zone, storageUrls);
    }
}
