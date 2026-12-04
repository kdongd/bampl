package kr.bampl.venue.entity;

import jakarta.persistence.CascadeType;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import kr.bampl.global.entity.BaseTimeEntity;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "venues")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Venue extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private VenueCategory category;

    @Column(nullable = false, length = 30)
    private String region;

    @Column(nullable = false, length = 200)
    private String address;

    private Double latitude;

    private Double longitude;

    @Column(length = 500)
    private String bookingUrl;

    @Column(length = 500)
    private String contactUrl;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private VenueStatus status;

    @ElementCollection
    @CollectionTable(name = "venue_moods", joinColumns = @JoinColumn(name = "venue_id"))
    @Column(name = "mood", nullable = false, length = 20)
    private Set<String> moods = new LinkedHashSet<>();

    @OneToMany(mappedBy = "venue", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id")
    private List<VenuePrice> prices = new ArrayList<>();

    @OneToMany(mappedBy = "venue", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("dayOfWeek, opensMinute")
    private List<VenueHour> hours = new ArrayList<>();

    /** 새 매장은 작성 중(DRAFT) 상태로 시작한다. */
    public static Venue create(String name, VenueCategory category, String region, String address) {
        Venue venue = new Venue();
        venue.name = name;
        venue.category = category;
        venue.region = region;
        venue.address = address;
        venue.status = VenueStatus.DRAFT;
        return venue;
    }

    public void changeLocation(Double latitude, Double longitude) {
        this.latitude = latitude;
        this.longitude = longitude;
    }

    public void changeLinks(String bookingUrl, String contactUrl) {
        this.bookingUrl = bookingUrl;
        this.contactUrl = contactUrl;
    }

    public void addMood(String mood) {
        moods.add(mood);
    }

    public void addPrice(VenuePrice price) {
        prices.add(price);
        price.assignTo(this);
    }

    public void addHour(VenueHour hour) {
        hours.add(hour);
        hour.assignTo(this);
    }

    public void publish() {
        this.status = VenueStatus.PUBLISHED;
    }

    public boolean isPublished() {
        return status == VenueStatus.PUBLISHED;
    }
}
