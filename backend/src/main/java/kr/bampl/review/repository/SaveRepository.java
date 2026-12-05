package kr.bampl.review.repository;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Set;
import kr.bampl.review.entity.Save;
import kr.bampl.review.entity.Save.SaveId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;


public interface SaveRepository extends JpaRepository<Save, SaveId> {

    /** 내 세이브, 최근 순 */
    @Query("select s from Save s join fetch s.venue v where s.id.userId = :userId and v.status = kr.bampl.venue.entity.VenueStatus.PUBLISHED order by s.createdAt desc")
    List<Save> findMine(@Param("userId") Long userId);

    long countByIdUserId(Long userId);

    /** 탈퇴할 때 */
    @Modifying
    @Query("delete from Save s where s.id.userId = :userId")
    void deleteAllByUserId(@Param("userId") Long userId);

    /** 이 매장들 중 내가 세이브한 매장 번호 (목록 카드의 세이브 표시) */
    @Query("select s.id.venueId from Save s where s.id.userId = :userId and s.id.venueId in :venueIds")
    Set<Long> findSavedVenueIds(@Param("userId") Long userId, @Param("venueIds") Collection<Long> venueIds);

    /**
     * 이달의 밤플: 기간 안에 세이브가 minSaves개 이상인 공개 매장을 세이브 많은 순(같으면 매장 번호 순)으로.
     * 세이브를 풀면 그 줄이 없어지므로 지금 남아 있는 세이브만 센다.
     *
     * @param category 업종 영문 이름 (null이면 전체)
     */
    @Query(value = """
            select s.venue_id as venueId, count(*) as saves
            from saves s
            join venues v on v.id = s.venue_id
            where v.status = 'PUBLISHED'
              and s.created_at >= :from and s.created_at < :to
              and (cast(:category as varchar) is null or v.category = cast(:category as varchar))
            group by s.venue_id
            having count(*) >= :minSaves
            order by count(*) desc, s.venue_id
            limit :size
            """, nativeQuery = true)
    List<VenueSaveCount> findTopSaved(@Param("from") Instant from, @Param("to") Instant to,
                                      @Param("category") String category, @Param("minSaves") long minSaves,
                                      @Param("size") int size);

    /** 매장 번호 · 세이브 수 */
    interface VenueSaveCount {

        Long getVenueId();

        long getSaves();
    }
}
