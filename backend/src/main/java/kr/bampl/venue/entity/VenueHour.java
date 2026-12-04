package kr.bampl.venue.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.DayOfWeek;
import kr.bampl.global.entity.DayOfWeekConverter;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 요일별 영업시간 한 구간.
 * 시간은 영업을 시작한 날 0시부터 센 분이라, 자정을 넘기면 1440(24:00)보다 커진다.
 * 예) 금 20:00 ~ 토 03:00 → FRIDAY, 1200, 1620
 */
@Entity
@Table(name = "venue_hours")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class VenueHour {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "venue_id")
    private Venue venue;

    @Convert(converter = DayOfWeekConverter.class)
    @Column(name = "weekday", nullable = false)
    private DayOfWeek dayOfWeek;

    @Column(nullable = false)
    private int opensMinute;

    @Column(nullable = false)
    private int closesMinute;

    private Integer lastOrderMinute;

    private Integer lastEntryMinute;

    public static VenueHour of(DayOfWeek dayOfWeek, int opensMinute, int closesMinute,
                               Integer lastOrderMinute, Integer lastEntryMinute) {
        VenueHour hour = new VenueHour();
        hour.dayOfWeek = dayOfWeek;
        hour.opensMinute = opensMinute;
        hour.closesMinute = closesMinute;
        hour.lastOrderMinute = lastOrderMinute;
        hour.lastEntryMinute = lastEntryMinute;
        return hour;
    }

    /** 자정을 넘겨 다음 날까지 영업하는지 */
    public boolean endsNextDay() {
        return closesMinute > 1440;
    }

    void assignTo(Venue venue) {
        this.venue = venue;
    }
}
