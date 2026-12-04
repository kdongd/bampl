package kr.bampl.global.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;

/**
 * 엔티티의 생성·수정 시각을 자동으로 채운다. ({@link kr.bampl.global.entity.BaseTimeEntity})
 */
@Configuration
@EnableJpaAuditing
public class JpaAuditingConfig {
}
