package kr.bampl.venue.service;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import kr.bampl.global.exception.BusinessException;
import kr.bampl.global.exception.ErrorCode;
import kr.bampl.global.storage.StorageUrls;
import kr.bampl.neighborhood.repository.NeighborhoodRepository;
import kr.bampl.review.dto.RatingResponse;
import kr.bampl.review.entity.Save;
import kr.bampl.review.repository.SaveRepository;
import kr.bampl.review.repository.SaveRepository.VenueSaveCount;
import kr.bampl.review.service.ReviewService;
import kr.bampl.venue.dto.HotPlaceResponse;
import kr.bampl.venue.dto.HotPlacesResponse;
import kr.bampl.venue.dto.VenueDetailResponse;
import kr.bampl.venue.dto.VenueListResponse;
import kr.bampl.venue.dto.VenueSearchCondition;
import kr.bampl.venue.dto.VenueSummaryResponse;
import kr.bampl.venue.entity.OpenStatus;
import kr.bampl.venue.entity.Venue;
import kr.bampl.venue.entity.VenueCategory;
import kr.bampl.venue.entity.VenueClosure;
import kr.bampl.venue.entity.VenueStatus;
import kr.bampl.venue.repository.NearestCursor;
import kr.bampl.venue.repository.VenueClosureRepository;
import kr.bampl.venue.repository.VenueDistance;
import kr.bampl.venue.repository.VenueRepository;
import kr.bampl.venue.repository.VenueSpecifications;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class VenueService {

    /** 상세 화면에 보여 줄 휴무일 기간 (오늘 포함 2주) */
    private static final int CLOSURE_DAYS = 14;

    /** 이달의 밤플: 이번 달 세이브가 이 수 이상이어야 순위에 든다 */
    static final long HOT_PLACE_MIN_SAVES = 100;

    /** 이달의 밤플: 1~5위까지 */
    static final int HOT_PLACE_MAX_RANK = 5;

    private final VenueRepository venueRepository;
    private final VenueClosureRepository venueClosureRepository;
    private final NeighborhoodRepository neighborhoodRepository;
    private final SaveRepository saveRepository;
    private final ReviewService reviewService;
    private final StorageUrls storageUrls;
    private final Clock clock;

    /**
     * 공개된 매장을 size개씩 보여 준다.
     * 내 위치를 보내면 가까운 순, 아니면 등록 순. 한 개를 더 읽어 보고 남으면 다음 페이지가 있다.
     * userId는 로그인했을 때만 (내 세이브 표시).
     */
    public VenueListResponse getVenues(VenueSearchCondition condition, String cursor, int size, Long userId) {
        validateNeighborhood(condition.neighborhoodId());
        LocalDateTime now = LocalDateTime.now(clock);
        Specification<Venue> spec = toSpecification(condition, now);

        return condition.hasLocation()
                ? getNearestVenues(spec, condition, cursor, size, now, userId)
                : getVenuesInOrder(spec, Boolean.TRUE.equals(condition.newest()), cursor, size, now, userId);
    }

    /** 공개된 매장만 보여 준다. 작성 중인 매장은 없는 매장처럼 404. */
    public VenueDetailResponse getVenue(Long venueId, Long userId) {
        Venue venue = venueRepository.findByIdAndStatus(venueId, VenueStatus.PUBLISHED)
                .orElseThrow(() -> new BusinessException(ErrorCode.VENUE_NOT_FOUND));

        LocalDateTime now = LocalDateTime.now(clock);
        LocalDate today = now.toLocalDate();
        // 어제 휴무는 영업 상태(새벽 영업)에만 쓰고, 화면에는 오늘부터 2주만 보여 준다
        List<LocalDate> closures = venueClosureRepository.findClosedDates(
                venueId, today.minusDays(1), today.plusDays(CLOSURE_DAYS - 1));
        List<LocalDate> upcoming = closures.stream().filter(date -> !date.isBefore(today)).toList();

        Optional<OpenStatus> openStatus = OpenStatus.of(venue.getHours(), Set.copyOf(closures), now);
        RatingResponse rating = reviewService.getRatings(List.of(venueId)).getOrDefault(venueId, RatingResponse.EMPTY);
        boolean saved = userId != null && !saveRepository.findSavedVenueIds(userId, List.of(venueId)).isEmpty();
        return VenueDetailResponse.of(venue, openStatus, upcoming, rating, saved, storageUrls);
    }

    /** 내가 세이브한 매장, 최근에 세이브한 순 */
    public List<VenueSummaryResponse> getSavedVenues(Long userId) {
        List<Venue> venues = saveRepository.findMine(userId).stream().map(Save::getVenue).toList();
        return toSummaries(venues, Map.of(), LocalDateTime.now(clock), userId);
    }

    /**
     * 이달의 밤플: 서울(서비스 지역 전체) · 이번 달(서울 기준 1일 0시부터) 세이브 100개 이상 · 세이브 순 1~5위.
     *
     * @param category 업종 (null이면 전체 업종에서 1~5위)
     */
    public HotPlacesResponse getHotPlaces(VenueCategory category, Long userId) {
        YearMonth month = YearMonth.now(clock);
        Instant from = month.atDay(1).atStartOfDay(clock.getZone()).toInstant();
        Instant to = month.plusMonths(1).atDay(1).atStartOfDay(clock.getZone()).toInstant();
        List<VenueSaveCount> counts = saveRepository.findTopSaved(
                from, to, category == null ? null : category.name(), HOT_PLACE_MIN_SAVES, HOT_PLACE_MAX_RANK);

        Map<Long, Venue> venues = venueRepository.findAllById(counts.stream().map(VenueSaveCount::getVenueId).toList())
                .stream().collect(Collectors.toMap(Venue::getId, Function.identity()));
        List<Venue> ordered = counts.stream().map(count -> venues.get(count.getVenueId())).toList();
        List<VenueSummaryResponse> summaries = toSummaries(ordered, Map.of(), LocalDateTime.now(clock), userId);

        List<HotPlaceResponse> places = new ArrayList<>();
        for (int i = 0; i < counts.size(); i++) {
            places.add(new HotPlaceResponse(i + 1, counts.get(i).getSaves(), summaries.get(i)));
        }
        return new HotPlacesResponse(month.toString(), HOT_PLACE_MIN_SAVES, HOT_PLACE_MAX_RANK, places);
    }

    /** 등록 순(newest면 최근 등록 순): 매장 번호를 커서로 쓴다. */
    private VenueListResponse getVenuesInOrder(Specification<Venue> spec, boolean newest, String cursor, int size,
                                               LocalDateTime now, Long userId) {
        Specification<Venue> paged = cursor == null
                ? spec
                : spec.and(newest
                        ? VenueSpecifications.idLessThan(parseIdCursor(cursor))
                        : VenueSpecifications.idGreaterThan(parseIdCursor(cursor)));
        Sort order = newest ? Sort.by(Sort.Direction.DESC, "id") : Sort.by("id");
        List<Venue> found = venueRepository.findBy(paged, query -> query.sortBy(order).limit(size + 1).all());

        boolean hasNext = found.size() > size;
        List<Venue> page = hasNext ? found.subList(0, size) : found;
        String nextCursor = hasNext ? String.valueOf(page.getLast().getId()) : null;

        return new VenueListResponse(toSummaries(page, Map.of(), now, userId), nextCursor);
    }

    /** 가까운 순: 거리와 매장 번호를 함께 커서로 쓴다. 거리는 DB가 계산한 값을 그대로 쓴다. */
    private VenueListResponse getNearestVenues(Specification<Venue> spec, VenueSearchCondition condition,
                                               String cursor, int size, LocalDateTime now, Long userId) {
        NearestCursor after = cursor == null ? null : parseNearestCursor(cursor);
        List<VenueDistance> found = venueRepository.findNearest(
                spec, condition.latitude(), condition.longitude(), after, size + 1);

        boolean hasNext = found.size() > size;
        List<VenueDistance> page = hasNext ? found.subList(0, size) : found;
        String nextCursor = hasNext
                ? new NearestCursor(page.getLast().distanceMeters(), page.getLast().venueId()).encode()
                : null;

        Map<Long, Long> distances = page.stream()
                .collect(Collectors.toMap(VenueDistance::venueId, VenueDistance::distanceMeters));
        Map<Long, Venue> venues = venueRepository.findAllById(distances.keySet()).stream()
                .collect(Collectors.toMap(Venue::getId, Function.identity()));
        List<Venue> ordered = page.stream().map(row -> venues.get(row.venueId())).toList();

        return new VenueListResponse(toSummaries(ordered, distances, now, userId), nextCursor);
    }

    /**
     * 카드마다 영업 상태 · 별점 · 내 세이브를 붙인다.
     * 휴무일은 페이지 매장의 어제 · 오늘 것만, 별점 · 세이브도 페이지 매장 것만 한 번에 읽는다.
     */
    private List<VenueSummaryResponse> toSummaries(List<Venue> venues, Map<Long, Long> distances, LocalDateTime now,
                                                   Long userId) {
        if (venues.isEmpty()) {
            return List.of();
        }
        LocalDate today = now.toLocalDate();
        List<Long> venueIds = venues.stream().map(Venue::getId).toList();
        Map<Long, RatingResponse> ratings = reviewService.getRatings(venueIds);
        Set<Long> saved = userId == null ? Set.of() : saveRepository.findSavedVenueIds(userId, venueIds);
        Map<Long, Set<LocalDate>> closuresByVenue = venueClosureRepository
                .findAllByVenues(venueIds, today.minusDays(1), today).stream()
                .collect(Collectors.groupingBy(closure -> closure.getVenue().getId(),
                        Collectors.mapping(VenueClosure::getBusinessDate, Collectors.toCollection(HashSet::new))));

        return venues.stream()
                .map(venue -> VenueSummaryResponse.of(
                        venue,
                        OpenStatus.of(venue.getHours(), closuresByVenue.getOrDefault(venue.getId(), Set.of()), now),
                        distances.get(venue.getId()),
                        ratings.getOrDefault(venue.getId(), RatingResponse.EMPTY),
                        saved.contains(venue.getId()),
                        storageUrls))
                .toList();
    }

    private void validateNeighborhood(Long neighborhoodId) {
        if (neighborhoodId != null && !neighborhoodRepository.existsById(neighborhoodId)) {
            throw BusinessException.invalidInput("neighborhoodId", "없는 동네입니다.", "Unknown neighborhood.");
        }
    }

    private Long parseIdCursor(String cursor) {
        try {
            return Long.parseLong(cursor);
        } catch (NumberFormatException e) {
            throw BusinessException.invalidInput("cursor", "형식이 올바르지 않습니다.", "Invalid format.");
        }
    }

    private NearestCursor parseNearestCursor(String cursor) {
        try {
            return NearestCursor.decode(cursor);
        } catch (IllegalArgumentException e) {
            throw BusinessException.invalidInput("cursor", "형식이 올바르지 않습니다.", "Invalid format.");
        }
    }

    private Specification<Venue> toSpecification(VenueSearchCondition condition, LocalDateTime now) {
        List<Specification<Venue>> specs = new ArrayList<>();
        specs.add(VenueSpecifications.isPublished());

        if (condition.neighborhoodId() != null) {
            specs.add(VenueSpecifications.neighborhoodEquals(condition.neighborhoodId()));
        }
        if (condition.category() != null) {
            specs.add(VenueSpecifications.categoryEquals(condition.category()));
        }
        if (StringUtils.hasText(condition.mood())) {
            specs.add(VenueSpecifications.hasMood(condition.mood()));
        }
        if (StringUtils.hasText(condition.keyword())) {
            specs.add(VenueSpecifications.keywordMatches(condition.keyword().strip()));
        }
        if (StringUtils.hasText(condition.priceUnit()) || condition.budget() != null) {
            String priceUnit = StringUtils.hasText(condition.priceUnit()) ? condition.priceUnit() : null;
            specs.add(VenueSpecifications.hasPriceWithin(priceUnit, condition.budget()));
        }
        if (condition.onlyOpenNow()) {
            specs.add(VenueSpecifications.openAt(now));
        }
        if (condition.hasBounds()) {
            specs.add(VenueSpecifications.withinBounds(condition));
        }
        return Specification.allOf(specs);
    }
}
