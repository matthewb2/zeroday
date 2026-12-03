package com.zerodaynet.backend.dto;

import jakarta.validation.constraints.NotBlank;

import java.util.Map;

public record UserOAuthSignupRequest(
        @NotBlank(message = "회원 구분은 필수입니다.")
        String type,

        @NotBlank(message = "loginType은 필수입니다.")
        String loginType,

        String email,
        String name,
        String image,
        Map<String, Object> extra
) {
}