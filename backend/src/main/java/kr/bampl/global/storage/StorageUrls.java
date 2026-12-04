package kr.bampl.global.storage;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * DB에 둔 저장 위치를 화면에서 쓸 전체 주소로 바꾼다.
 * DB에는 위치만 두므로, 저장소를 옮겨도 이 설정만 바꾸면 된다.
 */
@Component
@RequiredArgsConstructor
public class StorageUrls {

    private final StorageProperties properties;

    /** venues/12/1.jpg → https://files.bampl.kr/venues/12/1.jpg */
    public String toUrl(String storageKey) {
        String base = properties.publicUrl().replaceAll("/+$", "");
        return base + "/" + storageKey.replaceAll("^/+", "");
    }
}
