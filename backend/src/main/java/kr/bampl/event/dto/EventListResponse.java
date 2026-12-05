package kr.bampl.event.dto;

import java.util.List;

/** @param nextCursor 다음 페이지가 있으면 그대로 cursor로 보낸다. 마지막이면 null */
public record EventListResponse(List<EventOccurrenceResponse> events, String nextCursor) {
}
