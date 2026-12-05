package kr.bampl.global.storage;

import java.nio.file.Path;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * 로컬 개발용 사진 주소. bampl.storage.local-dir을 정했을 때만 켜진다.
 * 예) local-files/venues/12/1.jpg → http://127.0.0.1:8187/files/venues/12/1.jpg
 */
@Configuration
@ConditionalOnProperty("bampl.storage.local-dir")
public class LocalFilesConfig implements WebMvcConfigurer {

    private final StorageProperties properties;

    public LocalFilesConfig(StorageProperties properties) {
        this.properties = properties;
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String location = Path.of(properties.localDir()).toAbsolutePath().normalize().toUri().toString();
        registry.addResourceHandler("/files/**").addResourceLocations(location);
    }
}
