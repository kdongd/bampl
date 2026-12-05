package kr.bampl.global;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import kr.bampl.support.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

@IntegrationTest
@TestPropertySource(properties = "bampl.web.dir=src/test/resources/web-sample")
class WebAppTest {

    @Autowired
    MockMvc mockMvc;

    @Test
    void 첫_주소는_웹_화면을_보여준다() throws Exception {
        mockMvc.perform(get("/"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/index.html"));
        mockMvc.perform(get("/index.html"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("bampl web")));
    }

    @Test
    void 있는_파일은_그_파일을_보여준다() throws Exception {
        mockMvc.perform(get("/app.js"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("console.log")));
    }

    @Test
    void 앱_화면_주소로_바로_들어와도_웹_화면을_보여준다() throws Exception {
        mockMvc.perform(get("/venues/12"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("bampl web")));
    }

    @Test
    void 없는_API는_웹_화면이_아니라_404다() throws Exception {
        mockMvc.perform(get("/api/nothing-here")).andExpect(status().isNotFound());
        mockMvc.perform(get("/actuator/env")).andExpect(status().isNotFound());
    }

    @Test
    void API는_그대로_동작한다() throws Exception {
        mockMvc.perform(get("/actuator/health")).andExpect(status().isOk());
        mockMvc.perform(get("/api/venues")).andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("application/json"));
    }
}
