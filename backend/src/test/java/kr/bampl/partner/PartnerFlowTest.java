package kr.bampl.partner;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import java.util.zip.ZipInputStream;
import java.io.ByteArrayInputStream;
import javax.imageio.ImageIO;
import kr.bampl.global.security.Hashes;
import kr.bampl.support.TestcontainersConfig;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@SpringBootTest(properties={"bampl.partner.open=true","bampl.partner.sms-number=01000000000","bampl.partner.operator=가상 운영자"})
@ActiveProfiles("test")
@Import(TestcontainersConfig.class)
@AutoConfigureMockMvc
class PartnerFlowTest {
    @Autowired MockMvc mvc;
    @Autowired PartnerPolicy policy;
    @Autowired PartnerAdmin admin;
    @Autowired JdbcTemplate db;
    @Autowired ObjectMapper json;

    private Map<String,Object> submission() {
        return new LinkedHashMap<>(Map.of("venue","가상 매장 "+UUID.randomUUID(),"address","시험 주소",
                "signer","가상 서명자","version",policy.current().version(),"content",true,
                "authority",true,"privacy",true,"key",Hashes.randomToken(),"copySecret",Hashes.randomToken()));
    }

    private ResultActions submit(Map<String,Object> body) throws Exception {
        return mvc.perform(post("/api/partner/receipts").contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsBytes(body)));
    }

    private UUID receive(Map<String,Object> body) throws Exception {
        byte[] response=submit(body).andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();
        return UUID.fromString(json.readTree(response).get("id").asText());
    }

    private ResultActions change(UUID id,Map<String,Object> body) throws Exception {
        return mvc.perform(post("/api/admin/partner/"+id)
                .with(jwt().jwt(j->j.subject("77")).authorities(new SimpleGrantedAuthority("ROLE_ADMIN")))
                .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsBytes(body)));
    }

    @Test void publicAndAdminAccess() throws Exception {
        mvc.perform(get("/partner")).andExpect(status().isOk()).andExpect(content().contentTypeCompatibleWith("text/html"));
        mvc.perform(get("/partner/consent")).andExpect(status().isOk());
        mvc.perform(get("/partner/assets/03-detail.jpg")).andExpect(status().isOk());
        mvc.perform(get("/api/admin/partner")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/admin/partner/screen")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/admin/partner").with(jwt())).andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/partner/screen").with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN"))))
                .andExpect(status().isOk());
    }

    @Test void incompleteAndStaleSubmissions() throws Exception {
        var body=submission();
        body.put("privacy",false);
        submit(body).andExpect(status().isBadRequest());
        body.put("privacy",true);
        body.put("mapUrl","https://naver.me/Example");
        submit(body).andExpect(status().isBadRequest());
        body.remove("address");
        body.put("mapUrl","https://example.com/test");
        submit(body).andExpect(status().isBadRequest());
        body.put("mapUrl","https://naver.me/Example");
        body.put("version","0".repeat(64));
        submit(body).andExpect(status().isConflict());
    }

    @Test void immutableReceiptRetriesAndPdfCopies() throws Exception {
        var body=submission();
        UUID id=receive(body);
        assertThat(receive(body)).isEqualTo(id);
        mvc.perform(post("/api/partner/recovery").header("X-Request-Key",body.get("key"))
                .header("X-Copy-Token",body.get("copySecret"))).andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id.toString()));
        body.put("signer","다른 서명");
        submit(body).andExpect(status().isConflict());
        String path="/api/partner/copies/"+id;
        mvc.perform(post(path).header("X-Copy-Token",Hashes.randomToken())).andExpect(status().isNotFound());
        var response=mvc.perform(post(path).header("X-Copy-Token",body.get("copySecret")))
                .andExpect(status().isOk()).andExpect(header().string("Cache-Control","no-store"))
                .andReturn().getResponse();
        assertThat(new String(response.getContentAsByteArray(),0,8,java.nio.charset.StandardCharsets.US_ASCII)).isEqualTo("%PDF-1.4");
        assertThat(db.queryForObject("SELECT count(*) FROM partner_files WHERE case_id=?",Integer.class,id)).isEqualTo(3);
        for(String format:new String[]{"png","jpg"}){
            byte[] data=db.queryForObject("SELECT bytes FROM partner_files WHERE case_id=? AND format=?",byte[].class,id,format);
            try(var zip=new ZipInputStream(new ByteArrayInputStream(data))){
                int pages=0;
                while(zip.getNextEntry()!=null){
                    var image=ImageIO.read(new ByteArrayInputStream(zip.readAllBytes()));
                    assertThat(image.getWidth()).isEqualTo(900);
                    pages++;
                }
                assertThat(pages).isGreaterThan(1);
            }
        }
        db.update("UPDATE partner_cases SET copy_until=now() - interval '1 minute' WHERE id=?",id);
        mvc.perform(post(path).header("X-Copy-Token",body.get("copySecret"))).andExpect(status().isNotFound());
        change(id,Map.of("action","COPY","note","가상 매장 공식 경로에서 확인")).andExpect(status().isOk())
                .andExpect(jsonPath("$.fragment").isString());
    }

    @Test void approvalPublicationWithdrawalAndExpiry() throws Exception {
        UUID id=receive(submission());
        change(id,Map.of("action","REGISTER")).andExpect(status().isConflict());
        change(id,Map.of("action","VERIFY","approval","회신")).andExpect(status().isBadRequest());
        change(id,Map.of("action","VERIFY","approval","회신","materials","텍스트만")).andExpect(status().isBadRequest());
        change(id,Map.of("action","VERIFY","approval","회신","materials","텍스트만","channelSource","매장 홈페이지"))
                .andExpect(status().isBadRequest());
        change(id,Map.of("action","VERIFY","approval","가상 공식 계정 승인 회신","materials","텍스트만",
                "channelSource","직접 찾은 매장 홈페이지","authorityMatched",true)).andExpect(status().isOk());
        long neighborhood=db.queryForObject("SELECT min(id) FROM neighborhoods",Long.class);
        change(id,Map.of("action","REGISTER","category","BAR","address","시험 주소","neighborhoodId",neighborhood,
                "latitude",37.55,"longitude",127.02)).andExpect(status().isOk());
        long venue=db.queryForObject("SELECT venue_id FROM partner_cases WHERE id=?",Long.class,id);
        change(id,Map.of("action","KEEP","note","가상 분쟁 기록","until",OffsetDateTime.now().plusDays(1).toString()))
                .andExpect(status().isOk());
        change(id,Map.of("action","WITHDRAW","note","가상 공식 채널에서 철회 확인")).andExpect(status().isOk());
        assertThat(db.queryForObject("SELECT status FROM venues WHERE id=?",String.class,venue)).isEqualTo("DRAFT");
        assertThat(db.queryForObject("SELECT count(*) FROM partner_originals WHERE case_id=?",Integer.class,id)).isOne();
        change(id,Map.of("action","RELEASE")).andExpect(status().isOk());
        assertThat(db.queryForObject("SELECT count(*) FROM partner_originals WHERE case_id=?",Integer.class,id)).isZero();
        UUID pending=receive(submission());
        db.update("UPDATE partner_cases SET created_at=now()-interval '31 days' WHERE id=?",pending);
        admin.expire();
        assertThat(db.queryForObject("SELECT count(*) FROM partner_cases WHERE id=?",Integer.class,pending)).isZero();
    }
}
