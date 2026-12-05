package kr.bampl.user.service;

import kr.bampl.global.storage.StorageUrls;
import kr.bampl.user.dto.MeResponse;
import kr.bampl.user.entity.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** 회원을 내 정보 응답으로 바꾼다 (프로필 사진 위치 → 주소) */
@Component
@RequiredArgsConstructor
public class MeMapper {

    private final StorageUrls storageUrls;

    public MeResponse toResponse(User user) {
        String key = user.getProfileImageKey();
        return MeResponse.of(user, key == null ? null : storageUrls.toUrl(key));
    }
}
