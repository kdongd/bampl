package kr.bampl.event.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.MapsId;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.time.Instant;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

/** 행사 저장. 회원 · 행사 한 쌍에 하나 */
@Entity
@Table(name = "event_saves")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class EventSave {

    @EmbeddedId
    private EventSaveId id;

    @MapsId("eventId")
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "event_id")
    private Event event;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    public static EventSave of(Long userId, Event event) {
        EventSave save = new EventSave();
        save.id = new EventSaveId(userId, event.getId());
        save.event = event;
        return save;
    }

    @Embeddable
    @Getter
    @EqualsAndHashCode
    @NoArgsConstructor(access = AccessLevel.PROTECTED)
    @AllArgsConstructor
    public static class EventSaveId implements Serializable {

        @Column(name = "user_id")
        private Long userId;

        @Column(name = "event_id")
        private Long eventId;
    }
}
