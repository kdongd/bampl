package kr.bampl.user.service;

import java.time.Clock;
import java.time.YearMonth;
import kr.bampl.global.exception.BusinessException;
import kr.bampl.global.exception.ErrorCode;
import kr.bampl.global.storage.StorageUrls;
import kr.bampl.review.repository.ReviewRepository;
import kr.bampl.review.repository.SaveRepository;
import kr.bampl.user.dto.PublicProfileResponse;
import kr.bampl.user.entity.User;
import kr.bampl.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** 프로필 공유 링크로 여는 공개 프로필 */
@Service
@RequiredArgsConstructor
public class PublicProfileService {

    private final UserRepository userRepository;
    private final ReviewRepository reviewRepository;
    private final SaveRepository saveRepository;
    private final StorageUrls storageUrls;
    private final Clock clock;

    /** 탈퇴했거나 없는 회원은 404 */
    @Transactional(readOnly = true)
    public PublicProfileResponse get(Long userId) {
        User user = userRepository.findById(userId)
                .filter(User::isActive)
                .orElseThrow(() -> new BusinessException(ErrorCode.USER_NOT_FOUND));
        String key = user.getProfileImageKey();
        YearMonth joined = YearMonth.from(user.getCreatedAt().atZone(clock.getZone()));
        return new PublicProfileResponse(user.getId(), user.getNickname(),
                key == null ? null : storageUrls.toUrl(key), joined.toString(),
                reviewRepository.countByUserId(userId), saveRepository.countByIdUserId(userId));
    }
}
