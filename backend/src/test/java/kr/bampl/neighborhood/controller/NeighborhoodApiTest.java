package kr.bampl.neighborhood.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import kr.bampl.support.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MockMvc;

@IntegrationTest
class NeighborhoodApiTest {

    @Autowired
    MockMvc mockMvc;

    @Test
    void 동네_19곳을_표시_순서대로_주고_그_외_서울은_맨_뒤() throws Exception {
        mockMvc.perform(get("/api/neighborhoods"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(19))
                .andExpect(jsonPath("$[0].name").value("성수"))
                .andExpect(jsonPath("$[3].name").value("합정 · 망원"))
                .andExpect(jsonPath("$[18].name").value("그 외 서울"));
    }
}
