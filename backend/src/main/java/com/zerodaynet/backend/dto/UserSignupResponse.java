package com.zerodaynet.backend.dto;

public record UserSignupResponse(
        int ok,
        UserSignupItemResponse item
) {
}