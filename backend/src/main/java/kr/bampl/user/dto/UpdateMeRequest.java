package kr.bampl.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/** 내 정보 고치기. 지금은 닉네임만: 2~12자, 한글 · 영문 · 숫자 · 밑줄 (앞뒤 공백은 지운다) */
public record UpdateMeRequest(
        @NotBlank
        @Pattern(regexp = "^\\s*[가-힣A-Za-z0-9_]{2,12}\\s*$", message = "2~12자 한글 · 영문 · 숫자 · 밑줄(_)로 입력해 주세요.")
        String nickname) {
}
