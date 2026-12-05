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
 * 매장 가격 한 줄. (예: 칵테일 / 1잔 / 15,000 ~ 20,000원)
 */
@Entity
@Table(name = "venue_prices")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class VenuePrice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "venue_id")
    private Venue venue;

    @Column(nullable = false, length = 50)
    private String item;

    @Column(nullable = false, length = 20)
    private String unit;

    private Integer minWon;

    private Integer maxWon;

    /** 대표 메뉴 사진의 저장소 위치. 없으면 null */
    @Column(length = 300)
    private String photoKey;

    /** 정해진 가격. 최대 가격이 없으면 단일 가격이다. */
    public static VenuePrice fixed(String item, String unit, int minWon, Integer maxWon) {
        VenuePrice price = new VenuePrice();
        price.item = item;
        price.unit = unit;
        price.minWon = minWon;
        price.maxWon = maxWon;
        return price;
    }

    /** 그날그날 달라지는 가격 (시가) */
    public static VenuePrice variable(String item, String unit) {
        VenuePrice price = new VenuePrice();
        price.item = item;
        price.unit = unit;
        return price;
    }

    public void changePhoto(String photoKey) {
        this.photoKey = photoKey;
    }

    public PriceType getType() {
        if (minWon == null) {
            return PriceType.VARIABLE;
        }
        if (minWon == 0 && (maxWon == null || maxWon == 0)) {
            return PriceType.FREE;
        }
        if (maxWon == null || maxWon.equals(minWon)) {
            return PriceType.FIXED;
        }
        return PriceType.RANGE;
    }

    void assignTo(Venue venue) {
        this.venue = venue;
    }
}
