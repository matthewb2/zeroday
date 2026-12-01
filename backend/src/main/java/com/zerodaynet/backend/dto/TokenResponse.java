package com.zerodaynet.backend.dto;

public record TokenResponse(
        String accessToken,
        String refreshToken
) {
}