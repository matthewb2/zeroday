package com.zerodaynet.backend.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonInclude(JsonInclude.Include.ALWAYS)
public record UserSignupItemResponse(
        String email,
        String name,
        String type,
        String phone,
        String address,
        @JsonProperty("_id") Long id,
        String createdAt,
        String updatedAt
) {
}