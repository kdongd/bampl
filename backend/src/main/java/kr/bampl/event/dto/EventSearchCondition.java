package kr.bampl.event.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import java.time.LocalDate;
import kr.bampl.event.entity.EventCategory;

/**
 * 행사 목록 조건. 모두 비워도 된다.
 *
 * @param from 시작 날짜 (기본 오늘)
 * @param to   끝 날짜, 그날 시작하는 회차까지 (기본 from부터 7일, 최대 31일)
 */
public record EventSearchCondition(
        @Schema(description = "시작 날짜 (기본 오늘)", example = "2026-12-04") LocalDate from,
        @Schema(description = "끝 날짜 — 그날 시작하는 회차까지 (기본 from부터 7일, 최대 31일)") LocalDate to,
        @Schema(description = "행사 종류") EventCategory category,
        @Schema(description = "동네 번호") Long neighborhoodId) {
}
