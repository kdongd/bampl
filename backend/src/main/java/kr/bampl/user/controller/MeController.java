package kr.bampl.user.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import kr.bampl.global.security.CurrentUser;
import kr.bampl.user.dto.MeResponse;
import kr.bampl.user.dto.UpdateMeRequest;
import kr.bampl.user.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "내 정보", description = "로그인한 회원 정보 · 닉네임 · 탈퇴")
@RestController
@RequestMapping("/api/me")
@RequiredArgsConstructor
public class MeController {

    private final UserService userService;

    @Operation(summary = "내 정보", description = "이메일 · 닉네임 · 연결된 소셜 로그인 · 비밀번호 여부")
    @GetMapping
    public MeResponse me(@CurrentUser Long userId) {
        return userService.me(userId);
    }

    @Operation(summary = "내 정보 고치기", description = "닉네임 2~12자 (한글 · 영문 · 숫자 · 밑줄). 다른 회원과 같아도 된다")
    @PatchMapping
    public MeResponse update(@CurrentUser Long userId, @Valid @RequestBody UpdateMeRequest request) {
        return userService.changeNickname(userId, request.nickname().strip());
    }

    @Operation(summary = "탈퇴", description = "이메일 · 비밀번호 · 닉네임 · 소셜 연결 · 저장한 매장과 행사를 지우고 모든 기기에서 로그아웃")
    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void withdraw(@CurrentUser Long userId) {
        userService.withdraw(userId);
    }
}
