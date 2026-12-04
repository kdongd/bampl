package kr.bampl.venue.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDate;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 임시 휴무일. 날짜는 영업을 시작하는 날 기준이다.
 */
@Entity
@Table(name = "venue_closures")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class VenueClosure {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "venue_id")
    private Venue venue;

    @Column(nullable = false)
    private LocalDate businessDate;

    public static VenueClosure of(Venue venue, LocalDate businessDate) {
        VenueClosure closure = new VenueClosure();
        closure.venue = venue;
        closure.businessDate = businessDate;
        return closure;
    }
}
