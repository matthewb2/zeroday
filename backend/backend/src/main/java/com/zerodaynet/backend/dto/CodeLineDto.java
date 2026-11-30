package com.zerodaynet.backend.dto;

public record CodeLineDto(
        Integer line,
        String code,
        String highlight,
        String note
) {
}
