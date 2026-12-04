package kr.bampl.venue.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import kr.bampl.venue.entity.Venue;
import kr.bampl.venue.entity.VenueCategory;
import kr.bampl.venue.entity.VenuePrice;
import kr.bampl.venue.repository.VenueRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class VenueListApiTest {

    /** 다른 데이터와 섞이지 않도록 테스트 매장은 이 지역에만 만든다. */
    private static final String REGION = "테스트동";

    @Autowired
    MockMvc mockMvc;

    @Autowired
    VenueRepository venueRepository;

    @Test
    void 공개된_매장만_보여준다() throws Exception {
        save(published("공개 바", VenueCategory.BAR));
        save(Venue.create("작성 중 바", VenueCategory.BAR, REGION, "주소"));

        mockMvc.perform(get("/api/venues").param("region", REGION))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.venues.length()").value(1))
                .andExpect(jsonPath("$.venues[0].name").value("공개 바"))
                .andExpect(jsonPath("$.nextCursor").isEmpty());
    }

    @Test
    void 업종_분위기_이름으로_거른다() throws Exception {
        Venue quietBar = published("조용한 바", VenueCategory.BAR);
        quietBar.addMood("조용한");
        save(quietBar);
        save(published("신나는 클럽", VenueCategory.CLUB));

        mockMvc.perform(get("/api/venues").param("region", REGION).param("category", "BAR"))
                .andExpect(jsonPath("$.venues[*].name").value("조용한 바"));
        mockMvc.perform(get("/api/venues").param("region", REGION).param("mood", "조용한"))
                .andExpect(jsonPath("$.venues[*].name").value("조용한 바"));
        mockMvc.perform(get("/api/venues").param("region", REGION).param("keyword", "클럽"))
                .andExpect(jsonPath("$.venues[*].name").value("신나는 클럽"));
    }

    @Test
    void 예산_안에_드는_가격이_있는_매장만_보여준다() throws Exception {
        Venue cheap = published("저렴한 바", VenueCategory.BAR);
        cheap.addPrice(VenuePrice.fixed("칵테일", "1잔", 12000, null));
        save(cheap);

        Venue expensive = published("비싼 바", VenueCategory.BAR);
        expensive.addPrice(VenuePrice.fixed("칵테일", "1잔", 30000, null));
        save(expensive);

        Venue variable = published("시가 바", VenueCategory.BAR);
        variable.addPrice(VenuePrice.variable("칵테일", "1잔"));
        save(variable);

        mockMvc.perform(get("/api/venues").param("region", REGION)
                        .param("priceUnit", "1잔").param("budget", "20000"))
                .andExpect(jsonPath("$.venues[*].name").value("저렴한 바"));
    }

    @Test
    void 지도_범위_안의_매장만_보여준다() throws Exception {
        Venue inside = published("범위 안 바", VenueCategory.BAR);
        inside.changeLocation(37.54, 127.05);
        save(inside);

        Venue outside = published("범위 밖 바", VenueCategory.BAR);
        outside.changeLocation(37.40, 127.05);
        save(outside);

        mockMvc.perform(get("/api/venues").param("region", REGION)
                        .param("south", "37.5").param("north", "37.6")
                        .param("west", "127.0").param("east", "127.1"))
                .andExpect(jsonPath("$.venues[*].name").value("범위 안 바"));
    }

    @Test
    void 커서로_다음_페이지를_이어서_보여준다() throws Exception {
        Venue first = save(published("첫째 바", VenueCategory.BAR));
        save(published("둘째 바", VenueCategory.BAR));
        save(published("셋째 바", VenueCategory.BAR));

        mockMvc.perform(get("/api/venues").param("region", REGION).param("size", "1"))
                .andExpect(jsonPath("$.venues[*].name").value("첫째 바"))
                .andExpect(jsonPath("$.nextCursor").value(first.getId()));

        mockMvc.perform(get("/api/venues").param("region", REGION).param("size", "2")
                        .param("cursor", String.valueOf(first.getId())))
                .andExpect(jsonPath("$.venues.length()").value(2))
                .andExpect(jsonPath("$.venues[0].name").value("둘째 바"))
                .andExpect(jsonPath("$.nextCursor").isEmpty());
    }

    @Test
    void 한_번에_100개를_넘게_요청하면_400() throws Exception {
        mockMvc.perform(get("/api/venues").param("size", "101"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"))
                .andExpect(jsonPath("$.errors[0].field").value("size"));
    }

    @Test
    void 지도_범위를_일부만_보내면_400() throws Exception {
        mockMvc.perform(get("/api/venues").param("south", "37.5"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("boundsComplete"));
    }

    private Venue published(String name, VenueCategory category) {
        Venue venue = Venue.create(name, category, REGION, "서울 어딘가");
        venue.publish();
        return venue;
    }

    private Venue save(Venue venue) {
        return venueRepository.save(venue);
    }
}
