package com.zerodaynet.backend.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.Map;

@JsonInclude(JsonInclude.Include.ALWAYS)
public record UserListItemResponse(
        @JsonProperty("_id") Long id,
        String email,
        String name,
        String type,
        String phone,
        String address,
        String image,
        Map<String, Object> extra,
        String createdAt,
        String updatedAt
) {
}