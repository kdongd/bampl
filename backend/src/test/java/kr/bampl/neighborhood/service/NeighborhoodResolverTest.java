package kr.bampl.neighborhood.service;

import static org.assertj.core.api.Assertions.assertThat;

import kr.bampl.support.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

@IntegrationTest
class NeighborhoodResolverTest {

    @Autowired
    NeighborhoodResolver resolver;

    @Test
    void 지번_주소의_법정동으로_동네를_찾는다() {
        assertThat(resolver.resolve("서울 성동구 성수동2가 300-1").getName()).isEqualTo("성수");
        assertThat(resolver.resolve("서울특별시 마포구 망원동 412-9").getName()).isEqualTo("합정 · 망원");
    }

    @Test
    void 도로명_주소는_괄호_안의_법정동으로_찾는다() {
        assertThat(resolver.resolve("서울 마포구 와우산로 94 (서교동)").getName()).isEqualTo("홍대");
        assertThat(resolver.resolve("서울 중구 을지로 100 (을지로3가, 밤플빌딩)").getName()).isEqualTo("을지로");
    }

    @Test
    void 목록에_없는_동은_그_외_서울() {
        assertThat(resolver.resolve("서울 노원구 상계동 1").getName()).isEqualTo("그 외 서울");
        assertThat(resolver.resolve("서울 성동구 연무장길 10").getName()).isEqualTo("그 외 서울");
    }
}
