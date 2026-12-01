package com.zerodaynet.backend.dto;

public record PaginationResponse(
        int page,
        int limit,
        long total,
        int totalPages
) {
}