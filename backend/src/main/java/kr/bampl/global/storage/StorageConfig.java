package kr.bampl.global.storage;

import java.nio.file.Path;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** 설정에 따라 사진 저장소를 고른다: R2 계정이 있으면 R2, 로컬 폴더가 있으면 폴더, 둘 다 없으면 올리기 막기 */
@Configuration
public class StorageConfig {

    @Bean
    FileStorage fileStorage(StorageProperties properties) {
        if (properties.s3() != null && properties.s3().configured()) {
            return new S3FileStorage(properties.s3());
        }
        if (properties.localDir() != null && !properties.localDir().isBlank()) {
            return new LocalFileStorage(Path.of(properties.localDir()));
        }
        return new UnavailableFileStorage();
    }
}
