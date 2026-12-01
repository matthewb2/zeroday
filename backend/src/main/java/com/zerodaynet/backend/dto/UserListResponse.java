package com.zerodaynet.backend.dto;

import java.util.List;

public record UserListResponse(
        int ok,
        List<UserListItemResponse> item,
        PaginationResponse pagination
) {
}