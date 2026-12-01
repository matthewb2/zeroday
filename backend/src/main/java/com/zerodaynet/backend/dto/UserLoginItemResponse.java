package com.zerodaynet.backend.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

public record UserLoginItemResponse(
        @JsonProperty("_id") Long id,
        String email,
        String name,
        String type,
        String loginType,
        String phone,
        String address,
        String createdAt,
        String updatedAt,
        int notifications,
        TokenResponse token
) {
}