package kr.bampl.event.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.util.List;
import kr.bampl.event.dto.EventDetailResponse;
import kr.bampl.event.dto.EventListResponse;
import kr.bampl.event.dto.EventOccurrenceResponse;
import kr.bampl.event.dto.EventSearchCondition;
import kr.bampl.event.service.EventService;
import kr.bampl.global.security.OptionalUser;
import lombok.RequiredArgsConstructor;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "행사", description = "손님용 행사 조회")
@RestController
@RequestMapping("/api/events")
@RequiredArgsConstructor
public class EventController {

    private final EventService eventService;

    @Operation(summary = "이번 주 행사", description = "홈에 보여 줄 오늘부터 7일 안의 행사, 가까운 순 최대 10개")
    @GetMapping("/this-week")
    public List<EventOccurrenceResponse> getThisWeek() {
        return eventService.getThisWeek();
    }

    @Operation(summary = "행사 목록", description = "회차 단위, 가까운 순. 반복 행사는 범위 안 회차마다 한 칸씩. "
            + "다음 페이지는 응답의 nextCursor를 cursor로 그대로 보낸다.")
    @GetMapping
    public EventListResponse getEvents(
            @ParameterObject EventSearchCondition condition,
            @RequestParam(required = false) String cursor,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return eventService.getEvents(condition, cursor, size);
    }

    @Operation(summary = "행사 상세", description = "다가오는 회차 날짜들 · 예매 링크 포함. 로그인했으면 내 저장 여부도.")
    @GetMapping("/{eventId}")
    public EventDetailResponse getEvent(@PathVariable Long eventId, @OptionalUser Long userId) {
        return eventService.getEvent(eventId, userId);
    }
}
