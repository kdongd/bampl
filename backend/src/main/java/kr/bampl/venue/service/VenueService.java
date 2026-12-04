package kr.bampl.venue.service;

import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import kr.bampl.global.exception.BusinessException;
import kr.bampl.global.exception.ErrorCode;
import kr.bampl.venue.dto.VenueDetailResponse;
import kr.bampl.venue.dto.VenueListResponse;
import kr.bampl.venue.dto.VenueSearchCondition;
import kr.bampl.venue.dto.VenueSummaryResponse;
import kr.bampl.venue.entity.Venue;
import kr.bampl.venue.entity.VenueStatus;
import kr.bampl.venue.repository.VenueClosureRepository;
import kr.bampl.venue.repository.VenueRepository;
import kr.bampl.venue.repository.VenueSpecifications;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class VenueService {

    /** 상세 화면에 보여 줄 휴무일 기간 (오늘 포함 2주) */
    private static final int CLOSURE_DAYS = 14;

    private final VenueRepository venueRepository;
    private final VenueClosureRepository venueClosureRepository;
    private final Clock clock;

    /**
     * 공개된 매장을 id 순서로 size개씩 보여 준다.
     * 한 개를 더 읽어 보고, 남는 게 있으면 다음 페이지가 있다는 뜻이다.
     */
    public VenueListResponse getVenues(VenueSearchCondition condition, Long cursor, int size) {
        List<Venue> found = venueRepository.findBy(toSpecification(condition, cursor),
                query -> query.sortBy(Sort.by("id")).limit(size + 1).all());

        boolean hasNext = found.size() > size;
        List<Venue> page = hasNext ? found.subList(0, size) : found;
        Long nextCursor = hasNext ? page.getLast().getId() : null;

        return new VenueListResponse(page.stream().map(VenueSummaryResponse::from).toList(), nextCursor);
    }

    /** 공개된 매장만 보여 준다. 작성 중인 매장은 없는 매장처럼 404. */
    public VenueDetailResponse getVenue(Long venueId) {
        Venue venue = venueRepository.findByIdAndStatus(venueId, VenueStatus.PUBLISHED)
                .orElseThrow(() -> new BusinessException(ErrorCode.VENUE_NOT_FOUND));

        LocalDate today = LocalDate.now(clock);
        List<LocalDate> closedDates = venueClosureRepository.findClosedDates(
                venueId, today, today.plusDays(CLOSURE_DAYS - 1));

        return VenueDetailResponse.of(venue, closedDates);
    }

    private Specification<Venue> toSpecification(VenueSearchCondition condition, Long cursor) {
        List<Specification<Venue>> specs = new ArrayList<>();
        specs.add(VenueSpecifications.isPublished());

        if (cursor != null) {
            specs.add(VenueSpecifications.idGreaterThan(cursor));
        }
        if (StringUtils.hasText(condition.region())) {
            specs.add(VenueSpecifications.regionEquals(condition.region()));
        }
        if (condition.category() != null) {
            specs.add(VenueSpecifications.categoryEquals(condition.category()));
        }
        if (StringUtils.hasText(condition.mood())) {
            specs.add(VenueSpecifications.hasMood(condition.mood()));
        }
        if (StringUtils.hasText(condition.keyword())) {
            specs.add(VenueSpecifications.nameContains(condition.keyword().strip()));
        }
        if (StringUtils.hasText(condition.priceUnit()) || condition.budget() != null) {
            String priceUnit = StringUtils.hasText(condition.priceUnit()) ? condition.priceUnit() : null;
            specs.add(VenueSpecifications.hasPriceWithin(priceUnit, condition.budget()));
        }
        if (condition.hasBounds()) {
            specs.add(VenueSpecifications.withinBounds(condition));
        }
        return Specification.allOf(specs);
    }
}
