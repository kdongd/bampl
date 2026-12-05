package kr.bampl.event.entity;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.util.EnumSet;
import java.util.HashSet;
import java.util.Set;
import kr.bampl.global.entity.BaseTimeEntity;
import kr.bampl.global.entity.DayOfWeekConverter;
import kr.bampl.neighborhood.entity.Neighborhood;
import kr.bampl.user.entity.User;
import kr.bampl.venue.entity.Venue;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 행사. 반복 행사는 첫 회 시각 · 반복 요일 · 끝나는 날만 두고, 회차는 EventSchedule이 그때 펼친다.
 */
@Entity
@Table(name = "events")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Event extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "host_user_id")
    private User host;

    /** 밤플 매장에서 열면 그 매장, 밤플에 없는 곳이면 null (place*) */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "venue_id")
    private Venue venue;

    @Column(length = 100)
    private String placeName;

    @Column(length = 200)
    private String placeAddress;

    private Double placeLatitude;

    private Double placeLongitude;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "neighborhood_id")
    private Neighborhood neighborhood;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private EventCategory category;

    @Column(nullable = false, length = 100)
    private String title;

    @Column(length = 300)
    private String posterKey;

    @Column(length = 500)
    private String bookingUrl;

    /** 첫 회 시작 · 끝. 반복 회차도 같은 시각 · 같은 길이로 열린다 */
    @Column(nullable = false)
    private Instant startsAt;

    @Column(nullable = false)
    private Instant endsAt;

    /** 반복이 끝나는 날 (그날 회차까지). 비우면 계속 */
    private LocalDate repeatUntil;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private EventStatus status;

    @ElementCollection
    @CollectionTable(name = "event_weekdays", joinColumns = @JoinColumn(name = "event_id"))
    @Convert(converter = DayOfWeekConverter.class)
    @Column(name = "weekday", nullable = false)
    private Set<DayOfWeek> weekdays = EnumSet.noneOf(DayOfWeek.class);

    @ElementCollection
    @CollectionTable(name = "event_skips", joinColumns = @JoinColumn(name = "event_id"))
    @Column(name = "skip_date", nullable = false)
    private Set<LocalDate> skips = new HashSet<>();

    /** 밤플 매장에서 여는 행사 */
    public static Event atVenue(User host, Venue venue, EventCategory category, String title,
                                Instant startsAt, Instant endsAt, EventStatus status) {
        Event event = new Event();
        event.host = host;
        event.venue = venue;
        event.neighborhood = venue.getNeighborhood();
        event.category = category;
        event.title = title;
        event.startsAt = startsAt;
        event.endsAt = endsAt;
        event.status = status;
        return event;
    }

    /** 매주 고른 요일마다 반복 */
    public void repeat(Set<DayOfWeek> weekdays, LocalDate until) {
        this.weekdays.clear();
        this.weekdays.addAll(weekdays);
        this.repeatUntil = until;
    }

    public void skip(LocalDate date) {
        skips.add(date);
    }

    public void cancel() {
        status = EventStatus.CANCELED;
    }

    public boolean isRepeating() {
        return !weekdays.isEmpty();
    }

    public boolean isPublished() {
        return status == EventStatus.PUBLISHED && (venue == null || venue.isPublished());
    }

    /** 장소 이름: 밤플 매장 이름 또는 직접 적은 장소 이름 */
    public String getPlaceDisplayName() {
        return venue != null ? venue.getName() : placeName;
    }

    public String getPlaceDisplayAddress() {
        return venue != null ? venue.getAddress() : placeAddress;
    }
}
