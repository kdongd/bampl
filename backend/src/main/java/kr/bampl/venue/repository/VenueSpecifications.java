package kr.bampl.venue.repository;

import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import kr.bampl.venue.dto.VenueSearchCondition;
import kr.bampl.venue.entity.Venue;
import kr.bampl.venue.entity.VenueCategory;
import kr.bampl.venue.entity.VenuePrice;
import kr.bampl.venue.entity.VenueStatus;
import org.springframework.data.jpa.domain.Specification;

/**
 * 매장 목록 검색 조건을 하나씩 만든다. 각 조건은 VenueService에서 필요한 것만 골라 합친다.
 */
public final class VenueSpecifications {

    private VenueSpecifications() {
    }

    public static Specification<Venue> isPublished() {
        return (root, query, cb) -> cb.equal(root.get("status"), VenueStatus.PUBLISHED);
    }

    /** 커서 다음 매장부터 (id 오름차순) */
    public static Specification<Venue> idGreaterThan(Long cursor) {
        return (root, query, cb) -> cb.greaterThan(root.get("id"), cursor);
    }

    public static Specification<Venue> regionEquals(String region) {
        return (root, query, cb) -> cb.equal(root.get("region"), region);
    }

    public static Specification<Venue> categoryEquals(VenueCategory category) {
        return (root, query, cb) -> cb.equal(root.get("category"), category);
    }

    public static Specification<Venue> hasMood(String mood) {
        return (root, query, cb) -> cb.isMember(mood, root.get("moods"));
    }

    /** 이름에 검색어가 들어간 매장 (대소문자 무시, %·_는 글자 그대로 검색) */
    public static Specification<Venue> nameContains(String keyword) {
        String escaped = keyword.toLowerCase()
                .replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");
        return (root, query, cb) -> cb.like(cb.lower(root.get("name")), "%" + escaped + "%", '\\');
    }

    /**
     * 조건에 맞는 가격이 하나라도 있는 매장.
     * 단위만 보내면 그 단위 가격이 있는 매장, 예산까지 보내면 최소 가격이 예산 이하인 매장.
     */
    public static Specification<Venue> hasPriceWithin(String priceUnit, Integer budget) {
        return (root, query, cb) -> {
            Subquery<Long> subquery = query.subquery(Long.class);
            Root<VenuePrice> price = subquery.from(VenuePrice.class);
            subquery.select(price.get("id")).where(
                    cb.equal(price.get("venue"), root),
                    priceUnit == null ? cb.conjunction() : cb.equal(price.get("unit"), priceUnit),
                    budget == null ? cb.conjunction() : cb.le(price.get("minWon"), budget));
            return cb.exists(subquery);
        };
    }

    public static Specification<Venue> withinBounds(VenueSearchCondition condition) {
        return (root, query, cb) -> cb.and(
                cb.between(root.get("latitude"), condition.south(), condition.north()),
                cb.between(root.get("longitude"), condition.west(), condition.east()));
    }
}
