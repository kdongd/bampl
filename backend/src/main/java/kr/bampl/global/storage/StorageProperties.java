package kr.bampl.global.storage;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * 사진 파일 저장소 설정.
 *
 * @param publicUrl 저장소 파일을 누구나 볼 수 있는 주소의 앞부분 (예: https://files.bampl.kr)
 */
@ConfigurationProperties("bampl.storage")
public record StorageProperties(String publicUrl) {
}
