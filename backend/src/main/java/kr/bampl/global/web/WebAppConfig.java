package kr.bampl.global.web;

import java.io.IOException;
import java.nio.file.Path;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.Resource;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.ViewControllerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.PathResourceResolver;

/**
 * 앱의 웹 버전(Expo 웹 빌드)을 이 서버 주소에서 함께 보여 준다. bampl.web.dir을 정했을 때만 켜진다.
 * 파일이 있으면 그 파일을, 없으면 index.html을 돌려줘서 /venues/12 같은 앱 주소로 바로 들어와도 화면이 열린다.
 * API · 관리 · 사진 주소는 index.html로 넘기지 않는다 (없는 API는 404).
 */
@Configuration
@ConditionalOnProperty("bampl.web.dir")
public class WebAppConfig implements WebMvcConfigurer {

    private final String location;

    public WebAppConfig(@Value("${bampl.web.dir}") String dir) {
        this.location = Path.of(dir).toAbsolutePath().normalize().toUri().toString();
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/**")
                .addResourceLocations(location)
                .resourceChain(true)
                .addResolver(new AppPageResolver());
    }

    // 빈 주소(/)는 파일 찾기를 건너뛰므로 index.html로 넘긴다
    @Override
    public void addViewControllers(ViewControllerRegistry registry) {
        registry.addViewController("/").setViewName("forward:/index.html");
    }

    private static class AppPageResolver extends PathResourceResolver {

        @Override
        protected Resource getResource(String path, Resource location) throws IOException {
            Resource file = super.getResource(path, location);
            if (file != null) {
                return file;
            }
            if (path.startsWith("api/") || path.startsWith("actuator") || path.startsWith("files/")) {
                return null;
            }
            return super.getResource("index.html", location);
        }
    }
}
