package com.zerodaynet.backend.dto;

public record LabStepDto(
        Integer stepNumber,
        String title,
        String commandOrAction,
        String expectedOutput,
        String checkPoint
) {
}
