package kr.bampl.partner;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.*;
import kr.bampl.global.security.Hashes;
import kr.bampl.partner.PartnerInputs.Evidence;
import kr.bampl.partner.PartnerInputs.Submission;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
class PartnerReceipts {
    record Receipt(UUID id, String venue, String signedAt, String smsNumber) {}
    private final String smsNumber;
    record Original(Evidence evidence, String digest) {}
    record Document(String filename, String type, byte[] bytes) {}
    private final JdbcTemplate db;
    private final ObjectMapper json;
    private final Clock clock;
    private final PartnerPolicy terms;
    private final PartnerRenderer renderer;
    PartnerReceipts(JdbcTemplate db, ObjectMapper json, Clock clock, PartnerPolicy terms, PartnerRenderer renderer,
                    @org.springframework.beans.factory.annotation.Value("${bampl.partner.sms-number:}") String smsNumber) {
        if((terms.current().open() || !smsNumber.isEmpty()) && !smsNumber.matches("010[0-9]{8}")) throw new IllegalArgumentException("운영자 문자 수신번호 형식을 확인하세요.");
        this.smsNumber=smsNumber;
        this.db=db; this.json=json; this.clock=clock; this.terms=terms; this.renderer=renderer;
    }

    @Transactional
    public Receipt submit(Submission input) {
        var venue=PartnerInputs.clean(input.venue());
        var signer=PartnerInputs.clean(input.signer());
        var map=PartnerInputs.clean(input.mapUrl());
        var address=PartnerInputs.clean(input.address());
        if (venue.isBlank() || signer.isBlank() || (map.isEmpty()==address.isEmpty())
                || (!map.isEmpty() && !PartnerInputs.allowedMap(map)) || input.key().equals(input.copySecret())
                || !input.content() || !input.authority() || !input.privacy()) throw PartnerInputs.invalid();
        String requestHash=Hashes.sha256(input.key());
        // Serialize retries, including the first request before an id exists.
        db.queryForList("SELECT pg_advisory_xact_lock(hashtextextended(?,0))", requestHash);
        var existing=db.queryForList("SELECT id FROM partner_cases WHERE request_hash=?",UUID.class,requestHash);
        if (!existing.isEmpty()) {
            Evidence e=original(existing.getFirst()).evidence();
            if (!venue.equals(e.venue()) || !signer.equals(e.signer()) || !address.equals(e.address())
                    || !map.equals(e.mapUrl()) || !input.version().equals(e.policy().version())) {
                throw PartnerInputs.conflict("이미 다른 내용으로 접수되었습니다.");
            }
            return new Receipt(existing.getFirst(),venue,e.signedAt(),smsNumber);
        }
        var policy=terms.current();
        if (!policy.open()) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"접수 준비 중입니다.");
        if (!policy.version().equals(input.version())) throw PartnerInputs.conflict("동의서가 변경되었습니다. 새 전문을 확인해 주세요.");
        UUID id=UUID.randomUUID();
        var now=OffsetDateTime.now(clock);
        var evidence=new Evidence(id.toString(),now.toString(),venue,map,address,signer,true,true,true,policy);
        String snapshot=encode(evidence);
        db.update("""
                INSERT INTO partner_cases(id,request_hash,status,created_at,copy_hash,copy_until)
                VALUES (?,?,'PENDING',?,?,?)
                """,id,requestHash,now,Hashes.sha256(input.copySecret()),now.plusHours(24));
        db.update("INSERT INTO partner_originals VALUES (?,?,?)",id,snapshot,Hashes.sha256(snapshot));
        db.update("INSERT INTO partner_history(case_id,action,details) VALUES (?,'SUBMITTED','접수')",id);
        return new Receipt(id,venue,evidence.signedAt(),smsNumber);
    }

    Original original(UUID id) {
        return db.query("SELECT snapshot,digest FROM partner_originals WHERE case_id=?", (rs,n)->{
            String snapshot=rs.getString(1), digest=rs.getString(2);
            if (!Hashes.sha256(snapshot).equals(digest)) throw new IllegalStateException("동의 원본 무결성 오류");
            try { return new Original(json.readValue(snapshot,Evidence.class),digest); }
            catch (JsonProcessingException e) { throw new IllegalStateException("동의 원본 형식 오류",e); }
        },id).stream().findFirst().orElseThrow(PartnerReceipts::missing);
    }
    String encode(Object value) {
        try { return json.writeValueAsString(value); }
        catch (JsonProcessingException e) { throw new IllegalStateException(e); }
    }

    @Transactional(readOnly=true)
    public Receipt recover(String key,String token) {
        var ids=db.queryForList("""
                SELECT id FROM partner_cases WHERE request_hash=? AND copy_hash=? AND copy_until>?
                """,UUID.class,Hashes.sha256(key),Hashes.sha256(token),OffsetDateTime.now(clock));
        if(ids.isEmpty()) throw missing();
        var evidence=original(ids.getFirst()).evidence();
        return new Receipt(ids.getFirst(),evidence.venue(),evidence.signedAt(),smsNumber);
    }

    @Transactional
    public Document copy(UUID id, String token) {
        var permitted=db.queryForList("""
                SELECT id FROM partner_cases WHERE id=? AND copy_hash=? AND copy_until>? FOR UPDATE
                """,UUID.class,id,Hashes.sha256(token),OffsetDateTime.now(clock));
        if(permitted.isEmpty()) throw missing();
        return file(id,"pdf");
    }
    @Transactional
    public Document file(UUID id,String format) {
        if (!Set.of("pdf","png","jpg").contains(format)) throw PartnerInputs.invalid();
        lock(id);
        var stored=db.query("SELECT filename,content_type,bytes,digest FROM partner_files WHERE case_id=? AND format=?",
                (rs,n)->{
                    byte[] bytes=rs.getBytes(3);
                    if (!digest(bytes).equals(rs.getString(4))) throw new IllegalStateException("파일 무결성 오류");
                    return new Document(rs.getString(1),rs.getString(2),bytes);
                },id,format);
        if(!stored.isEmpty()) return stored.getFirst();
        var original=original(id);
        var documents=renderer.render(original);
        documents.forEach((kind,doc)->db.update("INSERT INTO partner_files VALUES (?,?,?,?,?,?)",
                id,kind,doc.type(),doc.filename(),digest(doc.bytes()),doc.bytes()));
        return documents.get(format);
    }
    void lock(UUID id) {
        if(db.queryForList("SELECT id FROM partner_cases WHERE id=? FOR UPDATE",UUID.class,id).isEmpty()) throw missing();
    }
    static String digest(byte[] bytes) {
        try { return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes)); }
        catch(NoSuchAlgorithmException e) {throw new IllegalStateException(e);}
    }
    static ResponseStatusException missing(){ return new ResponseStatusException(HttpStatus.NOT_FOUND,"접수 또는 유효한 사본 권한을 확인할 수 없습니다."); }
}
