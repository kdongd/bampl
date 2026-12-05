package kr.bampl.partner;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Pattern;
import java.util.Map;
import java.util.UUID;
import kr.bampl.global.security.CurrentUser;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.*;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@Validated
class PartnerHttp {
    private final PartnerReceipts receipts;
    private final PartnerAdmin admin;
    private final PartnerPolicy terms;
    PartnerHttp(PartnerReceipts receipts,PartnerAdmin admin,PartnerPolicy terms){this.receipts=receipts;this.admin=admin;this.terms=terms;}

    @GetMapping(value={"/partner","/partner/","/partner/consent","/partner/admin"},produces="text/html")
    ClassPathResource page(jakarta.servlet.http.HttpServletRequest request){
        return new ClassPathResource("partner/"+(request.getRequestURI().endsWith("/admin")?"operator-login.html":"partner.html"));
    }
    @GetMapping("/api/partner/policy") PartnerPolicy.Policy policy(){return terms.current();}
    @PostMapping("/api/partner/receipts") PartnerReceipts.Receipt submit(@Valid @RequestBody PartnerInputs.Submission s){
        return receipts.submit(s);
    }
    @PostMapping("/api/partner/recovery")
    PartnerReceipts.Receipt recover(@RequestHeader("X-Request-Key") @Pattern(regexp="[A-Za-z0-9_-]{43}") String key,
                                    @RequestHeader("X-Copy-Token") @Pattern(regexp="[A-Za-z0-9_-]{43}") String token){
        return receipts.recover(key,token);
    }
    @PostMapping("/api/partner/copies/{id}") ResponseEntity<byte[]> copy(@PathVariable UUID id,
            @RequestHeader("X-Copy-Token") @Pattern(regexp="[A-Za-z0-9_-]{43}") String token){
        return attachment(receipts.copy(id,token));
    }
    @GetMapping(value="/api/admin/partner/screen",produces="text/html")
    ClassPathResource adminScreen(){return new ClassPathResource("partner/admin.html");}
    @GetMapping("/api/admin/partner") Map<String,Object> list(){return admin.dashboard();}
    @GetMapping("/api/admin/partner/{id}") Map<String,Object> detail(@PathVariable UUID id){return admin.detail(id);}
    @PostMapping("/api/admin/partner/{id}") Map<String,String> change(@CurrentUser Long actor,@PathVariable UUID id,@Valid @RequestBody PartnerAdmin.Change c){
        return admin.change(id,actor,c);
    }
    @GetMapping("/api/admin/partner/{id}/files/{format}") ResponseEntity<byte[]> download(@PathVariable UUID id,@PathVariable String format){
        return attachment(receipts.file(id,format));
    }
    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<Map<String,String>> status(ResponseStatusException e){
        return ResponseEntity.status(e.getStatusCode()).body(Map.of("message",e.getReason()==null?"요청을 확인해 주세요.":e.getReason()));
    }
    private ResponseEntity<byte[]> attachment(PartnerReceipts.Document doc){
        return ResponseEntity.ok().contentType(MediaType.parseMediaType(doc.type()))
                .header(HttpHeaders.CONTENT_DISPOSITION,ContentDisposition.attachment().filename(doc.filename()).build().toString())
                .cacheControl(CacheControl.noStore()).body(doc.bytes());
    }
}
