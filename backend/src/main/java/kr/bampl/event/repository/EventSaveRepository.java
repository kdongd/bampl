package kr.bampl.event.repository;

import java.util.List;
import kr.bampl.event.entity.EventSave;
import kr.bampl.event.entity.EventSave.EventSaveId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EventSaveRepository extends JpaRepository<EventSave, EventSaveId> {

    /** 내가 저장한 공개 행사, 최근에 저장한 순 */
    @Query("""
            select s from EventSave s
            join fetch s.event e
            left join fetch e.venue v
            join fetch e.neighborhood
            where s.id.userId = :userId
              and e.status = kr.bampl.event.entity.EventStatus.PUBLISHED
              and (v.id is null or v.status = kr.bampl.venue.entity.VenueStatus.PUBLISHED)
            order by s.createdAt desc
            """)
    List<EventSave> findMine(@Param("userId") Long userId);

    /** 탈퇴할 때 */
    @Modifying
    @Query("delete from EventSave s where s.id.userId = :userId")
    void deleteAllByUserId(@Param("userId") Long userId);
}
