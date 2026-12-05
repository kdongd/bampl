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
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 매장 사진 한 장. 파일은 저장소에 있고, 여기에는 저장 위치만 둔다.
 * 전체 주소는 응답을 만들 때 저장소 주소를 붙여서 만든다 (StorageUrls).
 */
@Entity
@Table(name = "venue_photos")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class VenuePhoto {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "venue_id")
    private Venue venue;

    /** 저장소 안의 위치 (예: venues/12/1.jpg) */
    @Column(nullable = false, length = 300)
    private String storageKey;

    @Column(nullable = false)
    private int displayOrder;

    static VenuePhoto of(String storageKey, int displayOrder) {
        VenuePhoto photo = new VenuePhoto();
        photo.storageKey = storageKey;
        photo.displayOrder = displayOrder;
        return photo;
    }

    void assignTo(Venue venue) {
        this.venue = venue;
    }
}
