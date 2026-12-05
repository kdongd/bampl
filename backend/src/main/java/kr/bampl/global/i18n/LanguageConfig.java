package kr.bampl.global.i18n;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.LocaleResolver;

@Configuration
public class LanguageConfig {

    /** 이름이 localeResolver여야 스프링이 기본 것 대신 쓴다 */
    @Bean
    public LocaleResolver localeResolver() {
        return Language.resolver();
    }
}
