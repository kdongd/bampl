package kr.bampl.neighborhood.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 밤플 동네 (예: 성수, 합정 · 망원). 법정동 여러 개를 하나로 묶는다.
 * 동네 목록은 마이그레이션으로 넣고, 사장님이 고르지 않는다 — 주소로 자동 배정.
 */
@Entity
@Table(name = "neighborhoods")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Neighborhood {

    /** 목록에 없는 법정동이 들어가는 동네 */
    public static final String OTHER_SEOUL = "그 외 서울";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 30)
    private String name;

    @Column(nullable = false)
    private int displayOrder;

    public static Neighborhood create(String name, int displayOrder) {
        Neighborhood neighborhood = new Neighborhood();
        neighborhood.name = name;
        neighborhood.displayOrder = displayOrder;
        return neighborhood;
    }
}
