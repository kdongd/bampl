package kr.bampl.user.service;

import java.time.Clock;
import kr.bampl.auth.service.TokenService;
import kr.bampl.event.repository.EventSaveRepository;
import kr.bampl.global.exception.BusinessException;
import kr.bampl.global.exception.ErrorCode;
import kr.bampl.review.repository.SaveRepository;
import kr.bampl.user.dto.MeResponse;
import kr.bampl.user.entity.User;
import kr.bampl.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final TokenService tokenService;
    private final SaveRepository saveRepository;
    private final EventSaveRepository eventSaveRepository;
    private final Clock clock;

    @Transactional(readOnly = true)
    public MeResponse me(Long userId) {
        return MeResponse.from(getActiveUser(userId));
    }

    @Transactional
    public MeResponse changeNickname(Long userId, String nickname) {
        User user = getActiveUser(userId);
        user.changeNickname(nickname);
        return MeResponse.from(user);
    }

    /** 탈퇴: 개인정보 · 저장한 매장과 행사를 지우고 모든 기기에서 로그아웃 (리뷰는 누가 썼는지 모르게 남긴다) */
    @Transactional
    public void withdraw(Long userId) {
        getActiveUser(userId).withdraw(clock.instant());
        saveRepository.deleteAllByUserId(userId);
        eventSaveRepository.deleteAllByUserId(userId);
        tokenService.revokeAll(userId);
    }

    /** 토큰은 아직 살아 있어도 탈퇴했거나 없는 회원이면 로그인하지 않은 것으로 본다 */
    @Transactional(readOnly = true)
    public User getActiveUser(Long userId) {
        return userRepository.findById(userId)
                .filter(User::isActive)
                .orElseThrow(() -> new BusinessException(ErrorCode.UNAUTHORIZED));
    }
}
