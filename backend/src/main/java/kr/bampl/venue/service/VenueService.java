package kr.bampl.venue.service;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import kr.bampl.global.exception.BusinessException;
import kr.bampl.global.exception.ErrorCode;
import kr.bampl.venue.dto.VenueDetailResponse;
import kr.bampl.venue.entity.Venue;
import kr.bampl.venue.entity.VenueStatus;
import kr.bampl.venue.repository.VenueClosureRepository;
import kr.bampl.venue.repository.VenueRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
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

    /** 공개된 매장만 보여 준다. 작성 중인 매장은 없는 매장처럼 404. */
    public VenueDetailResponse getVenue(Long venueId) {
        Venue venue = venueRepository.findByIdAndStatus(venueId, VenueStatus.PUBLISHED)
                .orElseThrow(() -> new BusinessException(ErrorCode.VENUE_NOT_FOUND));

        LocalDate today = LocalDate.now(clock);
        List<LocalDate> closedDates = venueClosureRepository.findClosedDates(
                venueId, today, today.plusDays(CLOSURE_DAYS - 1));

        return VenueDetailResponse.of(venue, closedDates);
    }
}
