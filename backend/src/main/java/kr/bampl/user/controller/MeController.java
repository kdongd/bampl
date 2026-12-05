package kr.bampl.user.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import kr.bampl.global.security.CurrentUser;
import kr.bampl.user.dto.MeResponse;
import kr.bampl.user.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "내 정보", description = "로그인한 회원 정보 · 탈퇴")
@RestController
@RequestMapping("/api/me")
@RequiredArgsConstructor
public class MeController {

    private final UserService userService;

    @Operation(summary = "내 정보", description = "이메일 · 연결된 소셜 로그인 · 비밀번호 여부")
    @GetMapping
    public MeResponse me(@CurrentUser Long userId) {
        return userService.me(userId);
    }

    @Operation(summary = "탈퇴", description = "이메일 · 비밀번호 · 소셜 연결을 지우고 모든 기기에서 로그아웃")
    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void withdraw(@CurrentUser Long userId) {
        userService.withdraw(userId);
    }
}
