package kr.bampl.neighborhood.entity;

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
 * 동네에 속한 법정동 하나 (예: 성수 ← 성수동2가).
 */
@Entity
@Table(name = "neighborhood_dongs")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class NeighborhoodDong {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "neighborhood_id")
    private Neighborhood neighborhood;

    @Column(nullable = false, unique = true, length = 30)
    private String dongName;

    public static NeighborhoodDong of(Neighborhood neighborhood, String dongName) {
        NeighborhoodDong dong = new NeighborhoodDong();
        dong.neighborhood = neighborhood;
        dong.dongName = dongName;
        return dong;
    }
}
