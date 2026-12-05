package kr.bampl.partner;

import jakarta.validation.constraints.*;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.*;
import kr.bampl.global.security.Hashes;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class PartnerAdmin {
    record Change(@NotBlank String action,@Size(max=1800) String note,@Size(max=1500) String approval,
                  @Size(max=1500) String materials,@Size(max=400) String channelSource,boolean authorityMatched,OffsetDateTime until,Long venueId,
                  @Size(max=20) String category,Long neighborhoodId,@Size(max=200) String address,
                  Double latitude,Double longitude,@Size(max=1000) String description) {}
    private final JdbcTemplate db;
    private final PartnerReceipts receipts;
    private final Clock clock;
    PartnerAdmin(JdbcTemplate db,PartnerReceipts receipts,Clock clock){this.db=db;this.receipts=receipts;this.clock=clock;}

    Map<String,Object> dashboard() {
        var counts=new TreeMap<String,Long>();
        db.query("""
                SELECT status,sum(n) AS num FROM (
                  SELECT status,count(*) n FROM partner_cases GROUP BY status
                  UNION ALL SELECT status,total FROM partner_closed_counts
                ) combined GROUP BY status
                """,rs->{while(rs.next()) counts.put(rs.getString(1),rs.getLong(2));return null;});
        // Names are only available to authenticated administrators.
        var rows=db.queryForList("""
                SELECT c.id,c.status,c.created_at,c.venue_id,
                    o.snapshot::jsonb->>'venue' AS venue,o.snapshot::jsonb->>'signer' AS signer,
                    o.snapshot::jsonb->>'address' AS address,o.snapshot::jsonb->>'mapUrl' AS map_url
                FROM partner_cases c JOIN partner_originals o ON o.case_id=c.id ORDER BY c.created_at DESC
                """);
        return Map.of("counts",counts,"rows",rows,"neighborhoods",db.queryForList("SELECT id,name FROM neighborhoods ORDER BY display_order"));
    }
    @Transactional(readOnly=true)
    public Map<String,Object> detail(UUID id) {
        var original=receipts.original(id);
        return Map.of("original",original,"work",db.queryForMap("""
                SELECT status,verified_at,withdrawn_at,venue_id,keep_until,keep_reason FROM partner_cases WHERE id=?
                """,id),"history",db.queryForList("SELECT happened_at,actor,action,details FROM partner_history WHERE case_id=? ORDER BY seq",id));
    }
    @Transactional
    public Map<String,String> change(UUID id,Long actor,Change c) {
        receipts.lock(id);
        Map<String,Object> item=db.queryForMap("SELECT status,venue_id FROM partner_cases WHERE id=?",id);
        String state=(String)item.get("status");
        String note=c.note()==null?"":c.note().strip();
        String action=c.action();
        if((state.equals("REJECTED")||state.equals("WITHDRAWN")) && !Set.of("KEEP","RELEASE","NOTE").contains(action)) {
            throw PartnerInputs.conflict("종료된 접수입니다.");
        }
        switch(action) {
            case "NOTE" -> requireText(note);
            case "HOLD" -> { allowed(state,"PENDING","HOLD"); requireText(note); state="HOLD"; }
            case "VERIFY" -> {
                allowed(state,"PENDING","HOLD"); requireText(c.approval()); requireText(c.materials());
                requireText(c.channelSource());
                if(!c.authorityMatched()) throw PartnerInputs.invalid();
                note=receipts.encode(Map.of("독립적으로 확인한 연락 경로",c.channelSource(),
                        "서명자 성명·승인 권한과 게시 범위 확인",true,"확인 일시·요청 및 회신",c.approval(),"승인 자료 및 출처",c.materials(),"메모",note));
                db.update("UPDATE partner_cases SET verified_at=? WHERE id=?",OffsetDateTime.now(clock),id);
                state="VERIFIED";
            }
            case "REGISTER" -> {
                allowed(state,"VERIFIED");
                var evidence=receipts.original(id).evidence();
                long venueId=publish(evidence,c);
                db.update("UPDATE partner_cases SET venue_id=? WHERE id=?",venueId,id);
                note="공개한 매장 #"+venueId+" "+note; state="REGISTERED";
            }
            case "WITHDRAW" -> {
                requireText(note);
                if(item.get("venue_id") instanceof Number venue) {
                    db.update("UPDATE venues SET status='DRAFT', updated_at=now() WHERE id=?",venue.longValue());
                }
                db.update("UPDATE partner_cases SET withdrawn_at=?,copy_hash=NULL WHERE id=?",OffsetDateTime.now(clock),id);
                state="WITHDRAWN";
            }
            case "REJECT" -> {allowed(state,"PENDING","HOLD","VERIFIED");requireText(note);state="REJECTED";}
            case "KEEP" -> {
                requireText(note);
                if(c.until()==null || !c.until().isAfter(OffsetDateTime.now(clock)))throw PartnerInputs.invalid();
                db.update("UPDATE partner_cases SET keep_reason=?,keep_until=? WHERE id=?",note,c.until(),id);
                note+=" / 재검토·만료 "+c.until();
            }
            case "RELEASE" -> db.update("UPDATE partner_cases SET keep_reason=NULL,keep_until=NULL WHERE id=?",id);
            case "COPY" -> {
                requireText(note);
                String secret=Hashes.randomToken();
                db.update("UPDATE partner_cases SET copy_hash=?,copy_until=? WHERE id=?",
                        Hashes.sha256(secret),OffsetDateTime.now(clock).plusHours(24),id);
                history(id,actor,action,note);
                return Map.of("fragment","copy="+id+"."+secret);
            }
            default -> throw PartnerInputs.invalid();
        }
        db.update("UPDATE partner_cases SET status=? WHERE id=?",state,id);
        history(id,actor,action,note);
        if(Set.of("REJECTED","WITHDRAWN").contains(state)) eraseIfDue(id,state);
        return Map.of("status",state);
    }
    private long publish(PartnerInputs.Evidence e,Change c) {
        if(c.venueId()!=null){
            var matches=db.queryForList("SELECT id FROM venues WHERE id=? AND name=? AND status='DRAFT' FOR UPDATE",Long.class,c.venueId(),e.venue());
            if(matches.isEmpty())throw PartnerInputs.conflict("매장명과 일치하는 비공개 매장을 확인해 주세요.");
            db.update("UPDATE venues SET status='PUBLISHED',updated_at=now() WHERE id=?",c.venueId());
            return c.venueId();
        }
        if(c.category()==null || !Set.of("BAR","LOUNGE_BAR","CLUB","SOLO_BAR").contains(c.category())
                || c.neighborhoodId()==null || c.latitude()==null || c.longitude()==null
                || !Double.isFinite(c.latitude()) || !Double.isFinite(c.longitude())
                || Math.abs(c.latitude())>90 || Math.abs(c.longitude())>180) throw PartnerInputs.invalid();
        requireText(c.address());
        if(db.queryForList("SELECT id FROM neighborhoods WHERE id=?",Long.class,c.neighborhoodId()).isEmpty()) throw PartnerInputs.invalid();
        db.queryForList("SELECT pg_advisory_xact_lock(hashtextextended(?,1))", e.venue()+"|"+c.address().strip());
        if(!db.queryForList("SELECT id FROM venues WHERE name=? AND address=?",Long.class,e.venue(),c.address().strip()).isEmpty())
            throw PartnerInputs.conflict("같은 이름과 주소의 매장이 있습니다. 기존 매장을 확인해 주세요.");
        return db.queryForObject("""
                INSERT INTO venues(name,category,neighborhood_id,address,latitude,longitude,description,status)
                VALUES (?,?,?,?,?,?,?,'PUBLISHED') RETURNING id
                """,Long.class,e.venue(),c.category(),c.neighborhoodId(),c.address().strip(),c.latitude(),c.longitude(),c.description());
    }
    private void history(UUID id,Long actor,String action,String details){
        db.update("INSERT INTO partner_history(case_id,actor,action,details) VALUES (?,?,?,?)",id,actor,action,details);
    }
    private static void allowed(String actual,String... valid){
        if(!List.of(valid).contains(actual))throw PartnerInputs.conflict("접수 상태가 변경되었습니다. 새로 확인해 주세요.");
    }
    private static void requireText(String s){if(s==null || s.isBlank())throw PartnerInputs.invalid();}

    @Transactional
    public void expire(){
        var now=OffsetDateTime.now(clock);
        var rows=db.queryForList("""
                SELECT id,status FROM partner_cases
                WHERE ((status IN ('PENDING','HOLD') AND created_at<=?) OR status IN ('REJECTED','WITHDRAWN'))
                   AND (keep_until IS NULL OR keep_until<=?) FOR UPDATE SKIP LOCKED
                """,now.minusDays(30),now);
        for(var row:rows)eraseIfDue((UUID)row.get("id"),(String)row.get("status"));
    }
    private void eraseIfDue(UUID id,String state){
        int removed=db.update("DELETE FROM partner_cases WHERE id=? AND (keep_until IS NULL OR keep_until<=?)",id,OffsetDateTime.now(clock));
        if(removed==1) db.update("""
                INSERT INTO partner_closed_counts VALUES (?,1) ON CONFLICT(status)
                DO UPDATE SET total=partner_closed_counts.total+1
                """,Set.of("PENDING","HOLD").contains(state)?"EXPIRED":state);
    }
}
