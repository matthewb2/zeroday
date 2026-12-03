package com.zerodaynet.backend.dto;

import jakarta.validation.constraints.NotBlank;

public record UserOAuthLoginRequest(
        @NotBlank(message = "providerAccountId는 필수입니다.")
        String providerAccountId
) {
}