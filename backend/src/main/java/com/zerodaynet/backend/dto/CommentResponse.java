package com.zerodaynet.backend.dto;

import java.time.Instant;

public record CommentResponse(
        Long id,
        String content,
        Long authorId,
        String authorName,
        Instant createdAtUtc,
        Instant updatedAtUtc
) {
}
