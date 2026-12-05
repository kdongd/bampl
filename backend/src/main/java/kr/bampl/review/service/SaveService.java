package kr.bampl.review.service;

import kr.bampl.global.exception.BusinessException;
import kr.bampl.global.exception.ErrorCode;
import kr.bampl.review.entity.Save;
import kr.bampl.review.entity.Save.SaveId;
import kr.bampl.review.repository.SaveRepository;
import kr.bampl.user.service.UserService;
import kr.bampl.venue.entity.Venue;
import kr.bampl.venue.entity.VenueStatus;
import kr.bampl.venue.repository.VenueRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** 세이브 · 세이브 취소. 같은 요청을 두 번 보내도 결과가 같다 */
@Service
@RequiredArgsConstructor
@Transactional
public class SaveService {

    private final SaveRepository saveRepository;
    private final VenueRepository venueRepository;
    private final UserService userService;

    public void save(Long userId, Long venueId) {
        userService.getActiveUser(userId);
        Venue venue = venueRepository.findByIdAndStatus(venueId, VenueStatus.PUBLISHED)
                .orElseThrow(() -> new BusinessException(ErrorCode.VENUE_NOT_FOUND));
        if (!saveRepository.existsById(new SaveId(userId, venueId))) {
            saveRepository.save(Save.of(userId, venue));
        }
    }

    public void unsave(Long userId, Long venueId) {
        saveRepository.findById(new SaveId(userId, venueId)).ifPresent(saveRepository::delete);
    }
}
