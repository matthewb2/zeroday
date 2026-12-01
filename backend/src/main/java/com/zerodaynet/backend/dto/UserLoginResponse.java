package com.zerodaynet.backend.dto;

public record UserLoginResponse(
        int ok,
        UserLoginItemResponse item
) {
}