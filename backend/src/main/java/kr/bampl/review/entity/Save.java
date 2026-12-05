package kr.bampl.review.entity;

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
import kr.bampl.venue.entity.Venue;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

/** 세이브. 회원 · 매장 한 쌍에 하나 */
@Entity
@Table(name = "saves")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Save {

    @EmbeddedId
    private SaveId id;

    @MapsId("venueId")
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "venue_id")
    private Venue venue;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    public static Save of(Long userId, Venue venue) {
        Save save = new Save();
        save.id = new SaveId(userId, venue.getId());
        save.venue = venue;
        return save;
    }

    @Embeddable
    @Getter
    @EqualsAndHashCode
    @NoArgsConstructor(access = AccessLevel.PROTECTED)
    @AllArgsConstructor
    public static class SaveId implements Serializable {

        @Column(name = "user_id")
        private Long userId;

        @Column(name = "venue_id")
        private Long venueId;
    }
}
