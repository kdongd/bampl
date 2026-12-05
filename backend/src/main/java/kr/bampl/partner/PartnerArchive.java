package kr.bampl.partner;

import jakarta.annotation.PreDestroy;
import java.util.UUID;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;
import software.amazon.awssdk.auth.credentials.*;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.*;

/** Private S3 archive. Queue records contain object identifiers only and survive case erasure. */
@Component
@ConditionalOnProperty(name="bampl.partner.archive.enabled",havingValue="true")
class PartnerArchive {
    private final JdbcTemplate db;
    private final TransactionTemplate tx;
    private final String bucket;
    private final S3Client s3;
    PartnerArchive(JdbcTemplate db,TransactionTemplate tx,
                   @Value("${bampl.partner.archive.bucket}") String bucket,
                   @Value("${bampl.partner.archive.region:ap-northeast-2}") String region,
                   @Value("${bampl.partner.archive.access-key:}") String key,
                   @Value("${bampl.partner.archive.secret-key:}") String secret){
        if(bucket.isBlank() || key.isBlank()!=secret.isBlank()) throw new IllegalArgumentException("전용 증빙 버킷 설정 오류");
        this.db=db;this.tx=tx;this.bucket=bucket;
        var builder=S3Client.builder().region(Region.of(region));
        if(!key.isBlank()) builder.credentialsProvider(StaticCredentialsProvider.create(AwsBasicCredentials.create(key,secret)));
        s3=builder.build();
    }
    record Task(UUID id,String format,String op){}
    @PreDestroy void close(){s3.close();}
    @Scheduled(fixedDelay=30000,initialDelay=20000)
    void drain(){
        // Archive storage must be private; never return its URL to the browser.
        try{
            for(int i=0;i<12;i++){
                Boolean handled=tx.execute(status->processOne());
                if(!Boolean.TRUE.equals(handled))break;
            }
        }catch(RuntimeException ex){
            LoggerFactory.getLogger(getClass()).warn("비공개 증빙 버킷 동기화 재시도 예정 ({})",ex.getClass().getSimpleName());
        }
    }
    private boolean processOne(){
        var tasks=db.query("""
                SELECT case_id,format,op FROM partner_archive_queue ORDER BY queued_at
                FOR UPDATE SKIP LOCKED LIMIT 1
                """,(rs,n)->new Task(rs.getObject(1,UUID.class),rs.getString(2),rs.getString(3)));
        if(tasks.isEmpty())return false;
        Task task=tasks.getFirst();
        String key="partner/"+task.id()+"/"+task.format();
        if(task.op().equals("PUT")){
            var block=s3.getPublicAccessBlock(r->r.bucket(bucket)).publicAccessBlockConfiguration();
            if(block==null || !Boolean.TRUE.equals(block.blockPublicAcls()) || !Boolean.TRUE.equals(block.ignorePublicAcls())
                    || !Boolean.TRUE.equals(block.blockPublicPolicy()) || !Boolean.TRUE.equals(block.restrictPublicBuckets())){
                throw new IllegalStateException("증빙 버킷의 퍼블릭 액세스 차단 설정을 확인하세요.");
            }
            var files=db.query("SELECT bytes,content_type,digest FROM partner_files WHERE case_id=? AND format=?",
                    (rs,n)->{
                        byte[] bytes=rs.getBytes(1);String digest=rs.getString(3);
                        if(!PartnerReceipts.digest(bytes).equals(digest))throw new IllegalStateException("파일 무결성 오류");
                        s3.putObject(PutObjectRequest.builder().bucket(bucket).key(key).contentType(rs.getString(2))
                                .serverSideEncryption(ServerSideEncryption.AES256).metadata(java.util.Map.of("sha256",digest)).build(),
                                RequestBody.fromBytes(bytes));
                        return true;
                    },task.id(),task.format());
            if(files.isEmpty())eraseVersions(key);
        }else eraseVersions(key);
        db.update("DELETE FROM partner_archive_queue WHERE case_id=? AND format=?",task.id(),task.format());
        return true;
    }
    private void eraseVersions(String key){
        // Also erase prior versions and delete markers if bucket versioning is enabled.
        for(var page:s3.listObjectVersionsPaginator(r->r.bucket(bucket).prefix(key))){
            for(var v:page.versions())if(v.key().equals(key))delete(key,v.versionId());
            for(var marker:page.deleteMarkers())if(marker.key().equals(key))delete(key,marker.versionId());
        }
    }
    private void delete(String key,String version){
        s3.deleteObject(r->r.bucket(bucket).key(key).versionId(version));
    }
}
