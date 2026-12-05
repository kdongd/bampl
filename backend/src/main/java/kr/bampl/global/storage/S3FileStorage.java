package kr.bampl.global.storage;

import java.net.URI;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;

/** 운영: Cloudflare R2(S3 호환)에 파일을 둔다 */
class S3FileStorage implements FileStorage {

    private final S3Client client;
    private final String bucket;

    S3FileStorage(StorageProperties.S3 properties) {
        // R2는 지역 구분이 없어 auto를 쓰고, 계정 주소 뒤에 버킷 이름을 붙이는 방식(path-style)으로 부른다
        this.client = S3Client.builder()
                .endpointOverride(URI.create(properties.endpoint()))
                .region(Region.of("auto"))
                .forcePathStyle(true)
                .credentialsProvider(StaticCredentialsProvider.create(
                        AwsBasicCredentials.create(properties.accessKey(), properties.secretKey())))
                .build();
        this.bucket = properties.bucket();
    }

    @Override
    public void put(String key, byte[] bytes, String contentType) {
        client.putObject(request -> request.bucket(bucket).key(key).contentType(contentType),
                RequestBody.fromBytes(bytes));
    }

    @Override
    public void delete(String key) {
        client.deleteObject(request -> request.bucket(bucket).key(key));
    }
}
