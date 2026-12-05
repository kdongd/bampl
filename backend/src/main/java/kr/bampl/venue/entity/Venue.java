package kr.bampl.venue.entity;

import jakarta.persistence.CascadeType;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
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
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.Optional;
import kr.bampl.global.entity.BaseTimeEntity;
import kr.bampl.neighborhood.entity.Neighborhood;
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

    /** 주소로 자동 배정된 동네 (NeighborhoodResolver) */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "neighborhood_id")
    private Neighborhood neighborhood;

    @Column(nullable = false, length = 200)
    private String address;

    private Double latitude;

    private Double longitude;

    @Column(length = 500)
    private String bookingUrl;

    @Column(length = 500)
    private String contactUrl;

    /** 매장 소개 (상세 화면). 없으면 null */
    @Column(length = 1000)
    private String description;

    /** 전화번호 (상세 화면의 전화 버튼). 없으면 null */
    @Column(length = 20)
    private String phone;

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

    @OneToMany(mappedBy = "venue", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("displayOrder")
    private List<VenuePhoto> photos = new ArrayList<>();

    /** 새 매장은 작성 중(DRAFT) 상태로 시작한다. */
    public static Venue create(String name, VenueCategory category, Neighborhood neighborhood, String address) {
        Venue venue = new Venue();
        venue.name = name;
        venue.category = category;
        venue.neighborhood = neighborhood;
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

    public void changeIntro(String description, String phone) {
        this.description = description;
        this.phone = phone;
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

    /** 사진은 넣은 순서대로 보여 준다. 첫 번째 사진이 대표 사진. */
    public void addPhoto(String storageKey) {
        VenuePhoto photo = VenuePhoto.of(storageKey, photos.size());
        photos.add(photo);
        photo.assignTo(this);
    }

    /** 목록 카드에 보여 줄 대표 사진 */
    public Optional<VenuePhoto> getThumbnail() {
        return photos.stream().findFirst();
    }

    public boolean hasLocation() {
        return latitude != null && longitude != null;
    }

    public void publish() {
        this.status = VenueStatus.PUBLISHED;
    }

    public boolean isPublished() {
        return status == VenueStatus.PUBLISHED;
    }
}
