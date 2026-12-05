package kr.bampl.partner;

import jakarta.validation.constraints.*;
import java.net.URI;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

final class PartnerInputs {
    static final Set<String> NAVER = Set.of("naver.me","map.naver.com","m.map.naver.com","m.place.naver.com","pcmap.place.naver.com");
    record Submission(@NotBlank @Size(max=100) String venue, @Size(max=1000) String mapUrl,
                      @Size(max=200) String address, @NotBlank @Size(max=80) String signer,
                      @NotBlank @Pattern(regexp="[0-9a-f]{64}") String version,
                      boolean content, boolean authority, boolean privacy,
                      @NotBlank @Pattern(regexp="[A-Za-z0-9_-]{43}") String key,
                      @NotBlank @Pattern(regexp="[A-Za-z0-9_-]{43}") String copySecret) {}
    record Evidence(String id, String signedAt, String venue, String mapUrl, String address,
                    String signer, boolean content, boolean authority, boolean privacy, PartnerPolicy.Policy policy) {}
    static String clean(String value) {
        if (value == null) return "";
        if (value.codePoints().anyMatch(c -> Character.isISOControl(c))) throw invalid();
        return value.strip();
    }
    static boolean allowedMap(String value) {
        try {
            URI u = URI.create(value);
            return "https".equalsIgnoreCase(u.getScheme()) && u.getHost()!=null
                    && NAVER.contains(u.getHost().toLowerCase(java.util.Locale.ROOT)) && u.getUserInfo()==null
                    && u.getPort()==-1 && u.getRawPath()!=null && u.getRawPath().length()>1;
        } catch (IllegalArgumentException e) { return false; }
    }
    static ResponseStatusException invalid() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST,"입력한 정보와 필수 동의를 확인해 주세요.");
    }
    static ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT,message);
    }
    private PartnerInputs() {}
}
