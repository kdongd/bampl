package kr.bampl.event.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import kr.bampl.event.dto.SavedEventResponse;
import kr.bampl.event.service.EventSaveService;
import kr.bampl.global.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "행사 저장", description = "가고 싶은 행사 저장")
@RestController
@RequiredArgsConstructor
public class EventSaveController {

    private final EventSaveService eventSaveService;

    @Operation(summary = "행사 저장", description = "이미 저장했어도 같은 결과. 반복 행사는 행사 하나를 저장한다")
    @PutMapping("/api/events/{eventId}/save")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void save(@CurrentUser Long userId, @PathVariable Long eventId) {
        eventSaveService.save(userId, eventId);
    }

    @Operation(summary = "행사 저장 취소", description = "저장하지 않았어도 같은 결과")
    @DeleteMapping("/api/events/{eventId}/save")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unsave(@CurrentUser Long userId, @PathVariable Long eventId) {
        eventSaveService.unsave(userId, eventId);
    }

    @Operation(summary = "내가 저장한 행사", description = "다가오는 행사는 가까운 순, 그 뒤에 끝난 행사(ended)는 최근에 끝난 순")
    @GetMapping("/api/me/event-saves")
    public List<SavedEventResponse> getMine(@CurrentUser Long userId) {
        return eventSaveService.getMine(userId);
    }
}
