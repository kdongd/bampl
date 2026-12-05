package kr.bampl.venue.controller;

import static org.hamcrest.Matchers.contains;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import kr.bampl.neighborhood.entity.Neighborhood;
import kr.bampl.neighborhood.repository.NeighborhoodRepository;
import kr.bampl.support.FixedClock;
import kr.bampl.support.IntegrationTest;
import kr.bampl.venue.entity.Venue;
import kr.bampl.venue.entity.VenueCategory;
import kr.bampl.venue.entity.VenueClosure;
import kr.bampl.venue.entity.VenueHour;
import kr.bampl.venue.entity.VenuePrice;
import kr.bampl.venue.repository.VenueClosureRepository;
import kr.bampl.venue.repository.VenueRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@IntegrationTest
class VenueListApiTest {

    /** 테스트 속 "지금": 2026-12-04 (금) 21:00 */
    private static final LocalDate FRIDAY = LocalDate.of(2026, 12, 4);

    /** 성수역 근처 */
    private static final double MY_LAT = 37.5445;
    private static final double MY_LNG = 127.0557;

    @Autowired
    MockMvc mockMvc;

    @Autowired
    VenueRepository venueRepository;

    @Autowired
    VenueClosureRepository venueClosureRepository;

    @Autowired
    NeighborhoodRepository neighborhoodRepository;

    @MockitoBean
    Clock clock;

    /** 다른 데이터와 섞이지 않도록 테스트 매장은 이 동네에만 만든다. */
    private Neighborhood testTown;

    @BeforeEach
    void setUp() {
        FixedClock.fix(clock, FRIDAY.atTime(21, 0));
        testTown = neighborhoodRepository.save(Neighborhood.create("테스트동네", 100));
    }

    @Test
    void 공개된_매장만_보여준다() throws Exception {
        save(published("공개 바", VenueCategory.BAR));
        save(Venue.create("작성 중 바", VenueCategory.BAR, testTown, "주소"));

        search()
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.venues.length()").value(1))
                .andExpect(jsonPath("$.venues[0].name").value("공개 바"))
                .andExpect(jsonPath("$.nextCursor").isEmpty());
    }

    @Test
    void 카드에_칵테일바_동네_대표_사진_영업_상태를_보여준다() throws Exception {
        Venue venue = published("밤플 바", VenueCategory.BAR);
        venue.addPhoto("venues/1/front.jpg");
        venue.addPhoto("venues/1/inside.jpg");
        venue.addHour(VenueHour.of(DayOfWeek.FRIDAY, 1200, 1620, 1560, null));  // 20:00 ~ 03:00, 02:00 주문 마감
        save(venue);

        search()
                .andExpect(jsonPath("$.venues[0].categoryLabel").value("칵테일바"))
                .andExpect(jsonPath("$.venues[0].neighborhood.name").value("테스트동네"))
                .andExpect(jsonPath("$.venues[0].thumbnailUrl").value("http://127.0.0.1:8187/files/venues/1/front.jpg"))
                .andExpect(jsonPath("$.venues[0].openStatus.status").value("OPEN"))
                .andExpect(jsonPath("$.venues[0].openStatus.time").value("02:00"))
                .andExpect(jsonPath("$.venues[0].openStatus.timeType").value("LAST_ORDER"))
                .andExpect(jsonPath("$.venues[0].distanceMeters").isEmpty());
    }

    @Test
    void 사진과_영업시간이_없으면_비워서_준다() throws Exception {
        save(published("새 매장", VenueCategory.BAR));

        search()
                .andExpect(jsonPath("$.venues[0].thumbnailUrl").isEmpty())
                .andExpect(jsonPath("$.venues[0].openStatus").isEmpty());
    }

    @Test
    void 동네로_거른다() throws Exception {
        save(published("테스트동네 바", VenueCategory.BAR));
        Neighborhood other = neighborhoodRepository.save(Neighborhood.create("옆동네", 101));
        Venue elsewhere = Venue.create("옆동네 바", VenueCategory.BAR, other, "주소");
        elsewhere.publish();
        save(elsewhere);

        mockMvc.perform(get("/api/venues").param("neighborhoodId", String.valueOf(other.getId())))
                .andExpect(jsonPath("$.venues[*].name").value("옆동네 바"));
    }

    @Test
    void 업종_분위기_이름으로_거른다() throws Exception {
        Venue quietBar = published("조용한 바", VenueCategory.BAR);
        quietBar.addMood("조용한");
        save(quietBar);
        save(published("신나는 클럽", VenueCategory.CLUB));

        search().andExpect(jsonPath("$.venues.length()").value(2));
        search("category", "BAR").andExpect(jsonPath("$.venues[*].name").value("조용한 바"));
        search("mood", "조용한").andExpect(jsonPath("$.venues[*].name").value("조용한 바"));
        search("keyword", "클럽").andExpect(jsonPath("$.venues[*].name").value("신나는 클럽"));
    }

    @Test
    void 검색어는_동네_이름과_업종_이름에도_맞춘다() throws Exception {
        save(published("조용한 바", VenueCategory.BAR));
        save(published("신나는 클럽", VenueCategory.CLUB));

        search("keyword", "테스트동").andExpect(jsonPath("$.venues.length()").value(2));
        search("keyword", "칵테일").andExpect(jsonPath("$.venues[*].name").value("조용한 바"));
        search("keyword", "없는말").andExpect(jsonPath("$.venues.length()").value(0));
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

        search("priceUnit", "1잔", "budget", "20000")
                .andExpect(jsonPath("$.venues[*].name").value("저렴한 바"));
    }

    @Test
    void 영업_중인_매장만_보여준다() throws Exception {
        Venue open = published("영업 중 바", VenueCategory.BAR);
        open.addHour(VenueHour.of(DayOfWeek.FRIDAY, 1200, 1620, null, null));       // 20:00 ~ 03:00
        save(open);

        Venue notYet = published("오픈 전 바", VenueCategory.BAR);
        notYet.addHour(VenueHour.of(DayOfWeek.FRIDAY, 1320, 1620, null, null));     // 22:00 ~ 03:00
        save(notYet);

        Venue dayOff = published("오늘 휴무 바", VenueCategory.BAR);
        dayOff.addHour(VenueHour.of(DayOfWeek.FRIDAY, 1200, 1620, null, null));
        save(dayOff);
        venueClosureRepository.save(VenueClosure.of(dayOff, FRIDAY));

        save(published("영업시간 없는 바", VenueCategory.BAR));

        search("openNow", "true")
                .andExpect(jsonPath("$.venues[*].name").value("영업 중 바"));
    }

    @Test
    void 새벽에는_전날_시작한_영업도_영업_중으로_본다() throws Exception {
        FixedClock.fix(clock, FRIDAY.plusDays(1).atTime(1, 0));  // 토요일 01:00

        Venue lateNight = published("새벽 바", VenueCategory.BAR);
        lateNight.addHour(VenueHour.of(DayOfWeek.FRIDAY, 1200, 1620, null, null));  // 금 20:00 ~ 토 03:00
        save(lateNight);

        Venue closedFriday = published("금요일 휴무 바", VenueCategory.BAR);
        closedFriday.addHour(VenueHour.of(DayOfWeek.FRIDAY, 1200, 1620, null, null));
        save(closedFriday);
        venueClosureRepository.save(VenueClosure.of(closedFriday, FRIDAY));

        search("openNow", "true")
                .andExpect(jsonPath("$.venues[*].name").value("새벽 바"))
                .andExpect(jsonPath("$.venues[0].openStatus.status").value("OPEN"));
    }

    @Test
    void 내_위치를_보내면_가까운_순으로_거리와_함께_보여준다() throws Exception {
        save(located("먼 바", 37.5600, 127.0557));       // 약 1.7km
        save(located("가까운 바", 37.5454, 127.0557));   // 약 100m
        save(located("중간 바", 37.5500, 127.0557));     // 약 600m
        save(published("위치 없는 바", VenueCategory.BAR));

        nearby()
                .andExpect(jsonPath("$.venues.length()").value(3))
                .andExpect(jsonPath("$.venues[0].name").value("가까운 바"))
                .andExpect(jsonPath("$.venues[0].distanceMeters").value(100))
                .andExpect(jsonPath("$.venues[1].name").value("중간 바"))
                .andExpect(jsonPath("$.venues[2].name").value("먼 바"));
    }

    @Test
    void 가까운_순에서도_커서로_다음_페이지를_이어서_보여준다() throws Exception {
        save(located("첫째 바", 37.5454, 127.0557));
        // 거리가 같은 두 매장은 번호 순
        save(located("둘째 바", 37.5500, 127.0557));
        save(located("셋째 바", 37.5500, 127.0557));
        save(located("넷째 바", 37.5600, 127.0557));

        String cursor = nearby("size", "2")
                .andExpect(jsonPath("$.venues[*].name").value(contains("첫째 바", "둘째 바")))
                .andReturn().getResponse().getContentAsString()
                .replaceAll(".*\"nextCursor\":\"([^\"]+)\".*", "$1");

        nearby("size", "2", "cursor", cursor)
                .andExpect(jsonPath("$.venues[*].name").value(contains("셋째 바", "넷째 바")))
                .andExpect(jsonPath("$.nextCursor").isEmpty());
    }

    @Test
    void 커서로_다음_페이지를_이어서_보여준다() throws Exception {
        Venue first = save(published("첫째 바", VenueCategory.BAR));
        save(published("둘째 바", VenueCategory.BAR));
        save(published("셋째 바", VenueCategory.BAR));

        search("size", "1")
                .andExpect(jsonPath("$.venues[*].name").value("첫째 바"))
                .andExpect(jsonPath("$.nextCursor").value(String.valueOf(first.getId())));

        search("size", "2", "cursor", String.valueOf(first.getId()))
                .andExpect(jsonPath("$.venues.length()").value(2))
                .andExpect(jsonPath("$.venues[0].name").value("둘째 바"))
                .andExpect(jsonPath("$.nextCursor").isEmpty());
    }

    @Test
    void newest면_최근_등록한_매장부터_커서로_이어서_보여준다() throws Exception {
        save(published("첫째 바", VenueCategory.BAR));
        Venue second = save(published("둘째 바", VenueCategory.BAR));
        Venue third = save(published("셋째 바", VenueCategory.BAR));

        search("newest", "true", "size", "1")
                .andExpect(jsonPath("$.venues[*].name").value("셋째 바"))
                .andExpect(jsonPath("$.nextCursor").value(String.valueOf(third.getId())));

        search("newest", "true", "size", "1", "cursor", String.valueOf(third.getId()))
                .andExpect(jsonPath("$.venues[*].name").value("둘째 바"))
                .andExpect(jsonPath("$.nextCursor").value(String.valueOf(second.getId())));
    }

    @Test
    void 지도_범위_안의_매장만_보여준다() throws Exception {
        save(located("범위 안 바", 37.54, 127.05));
        save(located("범위 밖 바", 37.40, 127.05));

        search("south", "37.5", "north", "37.6", "west", "127.0", "east", "127.1")
                .andExpect(jsonPath("$.venues[*].name").value("범위 안 바"));
    }

    @Test
    void 없는_동네_번호면_400() throws Exception {
        mockMvc.perform(get("/api/venues").param("neighborhoodId", "999999"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"))
                .andExpect(jsonPath("$.errors[0].field").value("neighborhoodId"));
    }

    @Test
    void 위도_경도_중_하나만_보내면_400() throws Exception {
        mockMvc.perform(get("/api/venues").param("latitude", "37.5"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("locationComplete"));
    }

    @Test
    void 커서_모양이_맞지_않으면_400() throws Exception {
        mockMvc.perform(get("/api/venues").param("cursor", "abc"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("cursor"));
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

    /** 테스트동네 안에서 검색. 뒤에 이름 · 값을 짝으로 넘긴다. */
    private ResultActions search(String... params) throws Exception {
        var request = get("/api/venues").param("neighborhoodId", String.valueOf(testTown.getId()));
        for (int i = 0; i < params.length; i += 2) {
            request.param(params[i], params[i + 1]);
        }
        return mockMvc.perform(request);
    }

    /** 테스트동네 안에서 내 위치 기준 가까운 순 검색 */
    private ResultActions nearby(String... params) throws Exception {
        String[] all = new String[params.length + 4];
        all[0] = "latitude";
        all[1] = String.valueOf(MY_LAT);
        all[2] = "longitude";
        all[3] = String.valueOf(MY_LNG);
        System.arraycopy(params, 0, all, 4, params.length);
        return search(all);
    }

    private Venue published(String name, VenueCategory category) {
        Venue venue = Venue.create(name, category, testTown, "서울 어딘가");
        venue.publish();
        return venue;
    }

    private Venue located(String name, double latitude, double longitude) {
        Venue venue = published(name, VenueCategory.BAR);
        venue.changeLocation(latitude, longitude);
        return venue;
    }

    private Venue save(Venue venue) {
        return venueRepository.save(venue);
    }
}
