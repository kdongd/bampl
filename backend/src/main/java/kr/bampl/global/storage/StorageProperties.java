package kr.bampl.global.storage;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * 사진 파일 저장소 설정.
 *
 * @param publicUrl 저장소 파일을 누구나 볼 수 있는 주소의 앞부분 (예: https://files.bampl.kr)
 * @param localDir  로컬 개발에서만: 이 폴더에 파일을 두고 서버가 /files/** 주소로 직접 보여 준다 (운영은 비워 둔다)
 * @param s3        운영에서만: 파일을 올리는 S3 호환 저장소(Cloudflare R2) 계정
 */
@ConfigurationProperties("bampl.storage")
public record StorageProperties(String publicUrl, String localDir, S3 s3) {

    /**
     * @param endpoint  예: https://{계정 id}.r2.cloudflarestorage.com
     * @param bucket    버킷 이름
     * @param accessKey R2 API 토큰의 Access Key ID
     * @param secretKey R2 API 토큰의 Secret Access Key
     */
    public record S3(String endpoint, String bucket, String accessKey, String secretKey) {

        boolean configured() {
            return isSet(endpoint) && isSet(bucket) && isSet(accessKey) && isSet(secretKey);
        }

        private static boolean isSet(String value) {
            return value != null && !value.isBlank();
        }
    }
}
