package kr.bampl.auth.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import kr.bampl.auth.dto.AuthRequests.SocialExchangeRequest;
import kr.bampl.auth.service.SocialLoginService;
import kr.bampl.global.security.CurrentUser;
import kr.bampl.user.dto.MeResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "내 정보", description = "로그인한 회원 정보 · 닉네임 · 프로필 사진 · 탈퇴")
@RestController
@RequestMapping("/api/me/social")
@RequiredArgsConstructor
public class SocialAccountController {

    private final SocialLoginService socialLoginService;

    @Operation(summary = "소셜 계정 연결",
            description = "소셜 로그인 시작 → 콜백에서 받은 일회용 코드로 지금 계정에 붙인다. 다른 회원의 소셜 계정이면 409 SOCIAL_ALREADY_LINKED")
    @PostMapping
    public MeResponse connect(@CurrentUser Long userId, @Valid @RequestBody SocialExchangeRequest request) {
        return socialLoginService.connect(userId, request.ticket());
    }

    @Operation(summary = "소셜 계정 연결 해제", description = "하나뿐인 로그인 방법이면 409 LAST_LOGIN_METHOD")
    @DeleteMapping("/{provider}")
    public MeResponse disconnect(@CurrentUser Long userId, @PathVariable String provider) {
        return socialLoginService.disconnect(userId, AuthController.toProvider(provider));
    }
}
