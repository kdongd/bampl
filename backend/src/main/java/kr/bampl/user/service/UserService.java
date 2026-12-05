package kr.bampl.user.service;

import java.time.Clock;
import java.util.UUID;
import kr.bampl.auth.service.TokenService;
import kr.bampl.event.repository.EventSaveRepository;
import kr.bampl.global.exception.BusinessException;
import kr.bampl.global.exception.ErrorCode;
import kr.bampl.global.storage.FileStorage;
import kr.bampl.global.storage.ImageType;
import kr.bampl.review.repository.SaveRepository;
import kr.bampl.user.dto.MeResponse;
import kr.bampl.user.entity.User;
import kr.bampl.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
public class UserService {

    /** 프로필 사진 최대 크기 (application.yml의 multipart 한도와 같다) */
    static final int MAX_PROFILE_IMAGE_BYTES = 5 * 1024 * 1024;

    private final UserRepository userRepository;
    private final TokenService tokenService;
    private final SaveRepository saveRepository;
    private final EventSaveRepository eventSaveRepository;
    private final FileStorage fileStorage;
    private final MeMapper meMapper;
    private final Clock clock;

    @Transactional(readOnly = true)
    public MeResponse me(Long userId) {
        return meMapper.toResponse(getActiveUser(userId));
    }

    @Transactional
    public MeResponse changeNickname(Long userId, String nickname) {
        User user = getActiveUser(userId);
        user.changeNickname(nickname);
        return meMapper.toResponse(user);
    }

    /**
     * 프로필 사진 올리기: 파일 앞부분으로 형식을 확인하고 profiles/{회원 id}/{랜덤 이름}에 둔다.
     * 주소가 매번 달라 앱 · 브라우저에 남은 예전 사진이 보이지 않는다. 예전 파일은 지운다.
     */
    @Transactional
    public MeResponse changeProfileImage(Long userId, byte[] image) {
        User user = getActiveUser(userId);
        if (image.length > MAX_PROFILE_IMAGE_BYTES) {
            throw new BusinessException(ErrorCode.IMAGE_TOO_LARGE);
        }
        ImageType type = ImageType.detect(image).orElseThrow(() -> new BusinessException(ErrorCode.IMAGE_INVALID));
        String key = "profiles/%d/%s.%s".formatted(userId, UUID.randomUUID(), type.extension());
        fileStorage.put(key, image, type.contentType());

        String oldKey = user.getProfileImageKey();
        user.changeProfileImage(key);
        deleteQuietly(oldKey);
        return meMapper.toResponse(user);
    }

    /** 프로필 사진 지우기: 기본 이미지로 돌아간다 */
    @Transactional
    public MeResponse removeProfileImage(Long userId) {
        User user = getActiveUser(userId);
        String oldKey = user.getProfileImageKey();
        user.changeProfileImage(null);
        deleteQuietly(oldKey);
        return meMapper.toResponse(user);
    }

    /** 탈퇴: 개인정보 · 프로필 사진 · 저장한 매장과 행사를 지우고 모든 기기에서 로그아웃 (리뷰는 누가 썼는지 모르게 남긴다) */
    @Transactional
    public void withdraw(Long userId) {
        User user = getActiveUser(userId);
        String imageKey = user.getProfileImageKey();
        user.withdraw(clock.instant());
        deleteQuietly(imageKey);
        saveRepository.deleteAllByUserId(userId);
        eventSaveRepository.deleteAllByUserId(userId);
        tokenService.revokeAll(userId);
    }

    /** 예전 사진을 못 지워도 회원 요청은 성공시킨다. 남은 파일은 로그로 찾아 지운다 */
    private void deleteQuietly(String key) {
        if (key == null) {
            return;
        }
        try {
            fileStorage.delete(key);
        } catch (RuntimeException e) {
            log.warn("프로필 사진을 지우지 못했습니다: {}", key, e);
        }
    }

    /** 토큰은 아직 살아 있어도 탈퇴했거나 없는 회원이면 로그인하지 않은 것으로 본다 */
    @Transactional(readOnly = true)
    public User getActiveUser(Long userId) {
        return userRepository.findById(userId)
                .filter(User::isActive)
                .orElseThrow(() -> new BusinessException(ErrorCode.UNAUTHORIZED));
    }
}
