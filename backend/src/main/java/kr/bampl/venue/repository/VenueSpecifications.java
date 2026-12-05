package kr.bampl.venue.repository;

import jakarta.persistence.criteria.CommonAbstractCriteria;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import kr.bampl.venue.dto.VenueSearchCondition;
import kr.bampl.venue.entity.Venue;
import kr.bampl.venue.entity.VenueCategory;
import kr.bampl.venue.entity.VenueClosure;
import kr.bampl.venue.entity.VenueHour;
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

    /** 커서 다음 매장부터 (id 내림차순 — 최근 등록 순) */
    public static Specification<Venue> idLessThan(Long cursor) {
        return (root, query, cb) -> cb.lessThan(root.get("id"), cursor);
    }

    public static Specification<Venue> neighborhoodEquals(Long neighborhoodId) {
        return (root, query, cb) -> cb.equal(root.get("neighborhood").get("id"), neighborhoodId);
    }

    public static Specification<Venue> categoryEquals(VenueCategory category) {
        return (root, query, cb) -> cb.equal(root.get("category"), category);
    }

    public static Specification<Venue> hasMood(String mood) {
        return (root, query, cb) -> cb.isMember(mood, root.get("moods"));
    }

    /**
     * 검색어가 이름 · 동네 이름 · 업종 이름(칵테일바, Cocktail bar 등) 중 하나에 들어간 매장.
     * 업종 이름은 화면 언어와 상관없이 한국어 · 영어 둘 다 찾는다.
     * 대소문자는 무시하고, %·_는 글자 그대로 찾는다.
     */
    public static Specification<Venue> keywordMatches(String keyword) {
        String lower = keyword.toLowerCase();
        String pattern = "%" + lower
                .replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_") + "%";
        List<VenueCategory> categories = Arrays.stream(VenueCategory.values())
                .filter(category -> category.getKorean().toLowerCase().contains(lower)
                        || category.getEnglish().toLowerCase().contains(lower))
                .toList();
        return (root, query, cb) -> {
            List<Predicate> matches = new ArrayList<>();
            matches.add(cb.like(cb.lower(root.get("name")), pattern, '\\'));
            matches.add(cb.like(cb.lower(root.get("neighborhood").get("name")), pattern, '\\'));
            if (!categories.isEmpty()) {
                matches.add(root.get("category").in(categories));
            }
            return cb.or(matches.toArray(Predicate[]::new));
        };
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

    /**
     * 지금 영업 중인 매장 (규칙은 OpenStatus와 같다).
     * 오늘 시작한 영업 안에 있거나, 어제 시작한 영업이 자정을 넘겨 아직 이어지는 중이고, 그 영업을 시작한 날이 휴무가 아닌 매장.
     */
    public static Specification<Venue> openAt(LocalDateTime now) {
        LocalDate today = now.toLocalDate();
        LocalDate yesterday = today.minusDays(1);
        int minute = now.getHour() * 60 + now.getMinute();
        int minuteOfYesterday = minute + 24 * 60;

        return (root, query, cb) -> {
            Subquery<Long> subquery = query.subquery(Long.class);
            Root<VenueHour> hour = subquery.from(VenueHour.class);

            Predicate todayOpen = cb.and(
                    cb.equal(hour.get("dayOfWeek"), today.getDayOfWeek()),
                    cb.le(hour.get("opensMinute"), minute),
                    cb.gt(hour.get("closesMinute"), minute),
                    cb.not(closedOn(root, query, cb, today)));
            Predicate yesterdayContinuing = cb.and(
                    cb.equal(hour.get("dayOfWeek"), yesterday.getDayOfWeek()),
                    cb.gt(hour.get("closesMinute"), minuteOfYesterday),
                    cb.not(closedOn(root, query, cb, yesterday)));

            subquery.select(hour.get("id")).where(
                    cb.equal(hour.get("venue"), root),
                    cb.or(todayOpen, yesterdayContinuing));
            return cb.exists(subquery);
        };
    }

    /** 그날 임시 휴무인지 */
    private static Predicate closedOn(Root<Venue> root, CommonAbstractCriteria query,
                                      CriteriaBuilder cb, LocalDate date) {
        Subquery<Long> subquery = query.subquery(Long.class);
        Root<VenueClosure> closure = subquery.from(VenueClosure.class);
        subquery.select(closure.get("id")).where(
                cb.equal(closure.get("venue"), root),
                cb.equal(closure.get("businessDate"), date));
        return cb.exists(subquery);
    }
}
