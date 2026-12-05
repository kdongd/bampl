package kr.bampl.event.dto;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import kr.bampl.event.entity.EventCategory;
import kr.bampl.event.entity.EventSchedule.Occurrence;
import kr.bampl.global.storage.StorageUrls;

/**
 * 목록 한 칸 — 행사 한 회차. 매주 금요일 행사라면 범위 안의 금요일마다 한 칸씩.
 *
 * @param posterUrl 포스터 (없으면 null)
 */
public record EventOccurrenceResponse(
        Long eventId,
        String title,
        EventCategory category,
        String categoryLabel,
        String posterUrl,
        OffsetDateTime startsAt,
        OffsetDateTime endsAt,
        EventPlaceResponse place
) {

    public static EventOccurrenceResponse of(Occurrence occurrence, ZoneId zone, StorageUrls storageUrls) {
        var event = occurrence.event();
        return new EventOccurrenceResponse(
                event.getId(),
                event.getTitle(),
                event.getCategory(),
                event.getCategory().getLabel(),
                event.getPosterKey() == null ? null : storageUrls.toUrl(event.getPosterKey()),
                occurrence.startsAt().atZone(zone).toOffsetDateTime(),
                occurrence.endsAt().atZone(zone).toOffsetDateTime(),
                EventPlaceResponse.from(event));
    }
}
