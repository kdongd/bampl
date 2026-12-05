package kr.bampl.partner;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.util.List;
import kr.bampl.global.security.Hashes;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

@Component
class PartnerPolicy {
    record Clause(String title, String text) {}
    record Policy(String version, String operator, List<Clause> clauses, String signature, boolean open) {}
    private final Policy policy;

    PartnerPolicy(ObjectMapper json, @Value("${bampl.partner.operator:}") String operator,
                  @Value("${bampl.partner.open:false}") boolean open) throws IOException {
        operator = operator.strip();
        if (open && (operator.isEmpty() || operator.contains("[") || operator.length() > 100)) {
            throw new IllegalArgumentException("접수를 열려면 실제 밤플 운영자명을 설정해야 합니다.");
        }
        String name = operator.isEmpty() ? "밤플 운영자 (접수 준비 중)" : operator;
        var resource = new ClassPathResource("partner/terms.json");
        List<Clause> clauses;
        try (var in = resource.getInputStream()) {
            clauses = List.of(json.readValue(in, Clause[].class)).stream()
                    .map(c -> new Clause(c.title(), c.text().replace("{operator}", name))).toList();
        }
        String signature = "아래 버튼을 누르면 입력한 성명으로 전자서명합니다. 문자 앱에서 전송을 눌러 신청해 주세요.";
        String version = Hashes.sha256(json.writeValueAsString(clauses) + signature);
        policy = new Policy(version, operator, clauses, signature, open);
    }
    Policy current() { return policy; }
}
