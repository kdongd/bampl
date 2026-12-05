package kr.bampl.event.dto;

import java.time.ZoneId;
import java.time.OffsetDateTime;
import kr.bampl.event.entity.EventCategory;
import kr.bampl.event.entity.EventSchedule.Occurrence;
import kr.bampl.global.storage.StorageUrls;

/**
 * 내가 저장한 행사 한 칸. 목록 카드와 같은 모양에 끝났는지를 더한다.
 *
 * @param startsAt 다음 회차 (지금 열리고 있으면 그 회차, 다 끝났으면 마지막 회차)
 * @param ended    더 열릴 회차가 없음
 */
public record SavedEventResponse(
        Long eventId,
        String title,
        EventCategory category,
        String categoryLabel,
        String posterUrl,
        OffsetDateTime startsAt,
        OffsetDateTime endsAt,
        EventPlaceResponse place,
        boolean ended
) {

    public static SavedEventResponse of(Occurrence occurrence, boolean ended, ZoneId zone, StorageUrls storageUrls) {
        var card = EventOccurrenceResponse.of(occurrence, zone, storageUrls);
        return new SavedEventResponse(card.eventId(), card.title(), card.category(), card.categoryLabel(),
                card.posterUrl(), card.startsAt(), card.endsAt(), card.place(), ended);
    }
}
