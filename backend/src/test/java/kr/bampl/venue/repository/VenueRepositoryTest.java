package kr.bampl.venue.repository;

import static org.assertj.core.api.Assertions.assertThat;

import jakarta.persistence.EntityManager;
import java.time.DayOfWeek;
import kr.bampl.venue.entity.PriceType;
import kr.bampl.venue.entity.Venue;
import kr.bampl.venue.entity.VenueCategory;
import kr.bampl.venue.entity.VenueHour;
import kr.bampl.venue.entity.VenuePrice;
import kr.bampl.venue.entity.VenueStatus;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class VenueRepositoryTest {

    @Autowired
    VenueRepository venues;

    @Autowired
    EntityManager em;

    @Test
    void 매장을_가격_영업시간_분위기와_함께_저장하고_다시_읽는다() {
        Venue venue = Venue.create("밤플 바", VenueCategory.BAR, "성수", "서울 성동구 성수이로 1");
        venue.addMood("조용한");
        venue.addPrice(VenuePrice.fixed("칵테일", "1잔", 15000, 20000));
        venue.addPrice(VenuePrice.variable("위스키", "1잔"));
        // 금 20:00 ~ 토 03:00, 라스트오더 02:30
        venue.addHour(VenueHour.of(DayOfWeek.FRIDAY, 1200, 1620, 1590, null));
        venues.save(venue);

        em.flush();
        em.clear();

        Venue found = venues.findById(venue.getId()).orElseThrow();
        assertThat(found.getStatus()).isEqualTo(VenueStatus.DRAFT);
        assertThat(found.getCreatedAt()).isNotNull();
        assertThat(found.getMoods()).containsExactly("조용한");
        assertThat(found.getPrices()).extracting(VenuePrice::getType).containsExactly(PriceType.RANGE, PriceType.VARIABLE);
        assertThat(found.getHours()).singleElement().satisfies(hour -> {
            assertThat(hour.getDayOfWeek()).isEqualTo(DayOfWeek.FRIDAY);
            assertThat(hour.endsNextDay()).isTrue();
        });
    }
}
