package kr.bampl.user.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import kr.bampl.user.dto.PublicProfileResponse;
import kr.bampl.user.service.PublicProfileService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "공개 프로필", description = "프로필 공유 링크로 누구나 보는 회원 정보")
@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserProfileController {

    private final PublicProfileService publicProfileService;

    @Operation(summary = "공개 프로필", description = "닉네임 · 프로필 사진 · 가입한 달 · 리뷰 수 · 저장한 매장 수. 탈퇴 · 없는 회원은 404")
    @GetMapping("/{userId}/profile")
    public PublicProfileResponse profile(@PathVariable Long userId) {
        return publicProfileService.get(userId);
    }
}
