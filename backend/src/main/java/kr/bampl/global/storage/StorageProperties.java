package kr.bampl.global.storage;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * 사진 파일 저장소 설정.
 *
 * @param publicUrl 저장소 파일을 누구나 볼 수 있는 주소의 앞부분 (예: https://files.bampl.kr)
 * @param localDir  로컬 개발에서만: 이 폴더의 파일을 서버가 /files/** 주소로 직접 보여 준다 (운영은 비워 둔다)
 */
@ConfigurationProperties("bampl.storage")
public record StorageProperties(String publicUrl, String localDir) {
}
