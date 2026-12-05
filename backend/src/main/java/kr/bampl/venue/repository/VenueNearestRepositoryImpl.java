package kr.bampl.venue.repository;

import jakarta.persistence.EntityManager;
import jakarta.persistence.Tuple;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import java.util.ArrayList;
import java.util.List;
import kr.bampl.venue.entity.Venue;
import lombok.RequiredArgsConstructor;
import org.springframework.data.jpa.domain.Specification;

@RequiredArgsConstructor
class VenueNearestRepositoryImpl implements VenueNearestRepository {

    private static final double EARTH_RADIUS_METERS = 6_371_000;

    private final EntityManager em;

    @Override
    public List<VenueDistance> findNearest(Specification<Venue> spec, double latitude, double longitude,
                                           NearestCursor after, int limit) {
        CriteriaBuilder cb = em.getCriteriaBuilder();
        CriteriaQuery<Tuple> query = cb.createTupleQuery();
        Root<Venue> root = query.from(Venue.class);

        Expression<Long> id = root.get("id");
        Expression<Double> distance = distanceMeters(cb, root, latitude, longitude);

        List<Predicate> where = new ArrayList<>();
        where.add(spec.toPredicate(root, query, cb));
        where.add(cb.isNotNull(root.get("latitude")));
        if (after != null) {
            double afterDistance = after.distanceMeters();
            where.add(cb.or(
                    cb.gt(distance, afterDistance),
                    cb.and(cb.equal(distance, afterDistance), cb.gt(id, after.venueId()))));
        }

        query.multiselect(id, distance)
                .where(where.toArray(Predicate[]::new))
                .orderBy(cb.asc(distance), cb.asc(id));

        return em.createQuery(query).setMaxResults(limit).getResultList().stream()
                .map(row -> new VenueDistance(row.get(0, Long.class), Math.round(row.get(1, Double.class))))
                .toList();
    }

    /**
     * 두 지점 사이 거리 (하버사인 공식, 미터 단위로 반올림).
     * 반올림한 정수 미터를 정렬 · 커서 · 응답에 똑같이 써서 다음 페이지에서 겹치거나 빠지는 매장이 없다.
     */
    private Expression<Double> distanceMeters(CriteriaBuilder cb, Root<Venue> root, double latitude, double longitude) {
        double myLat = Math.toRadians(latitude);
        double myLng = Math.toRadians(longitude);
        Expression<Double> lat = fn(cb, "radians", root.get("latitude"));
        Expression<Double> lng = fn(cb, "radians", root.get("longitude"));

        Expression<Double> sinHalfLat = fn(cb, "sin", cb.prod(cb.diff(lat, myLat), 0.5));
        Expression<Double> sinHalfLng = fn(cb, "sin", cb.prod(cb.diff(lng, myLng), 0.5));
        Expression<Double> haversine = cb.sum(
                cb.prod(sinHalfLat, sinHalfLat),
                cb.prod(cb.prod(fn(cb, "cos", lat), Math.cos(myLat)), cb.prod(sinHalfLng, sinHalfLng)));

        Expression<Double> meters = cb.prod(fn(cb, "asin", fn(cb, "sqrt", haversine)), 2 * EARTH_RADIUS_METERS);
        return fn(cb, "round", meters);
    }

    private static Expression<Double> fn(CriteriaBuilder cb, String name, Expression<?> argument) {
        return cb.function(name, Double.class, argument);
    }
}
