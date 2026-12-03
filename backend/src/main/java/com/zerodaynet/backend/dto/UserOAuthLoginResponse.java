package com.zerodaynet.backend.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.Map;

public record UserOAuthLoginResponse(
        @JsonProperty("_id") Long id,
        String type,
        String loginType,
        String name,
        String email,
        String image,
        Map<String, Object> extra,
        String createdAt,
        String updatedAt,
        int notifications,
        TokenResponse token
) {
}