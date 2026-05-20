package com.shaperun.domain.record.dto;

import java.time.LocalDateTime;

public record BriefRecordResponse(
        Long id,
        String name,
        LocalDateTime startTime,
        Double distance,
        Integer averagePace
) {

    public BriefRecordResponse(BriefRecordProjection projection) {
        this(
                projection.getId(),
                projection.getName(),
                projection.getStartTime(),
                projection.getDistance(),
                projection.getAveragePace()
        );
    }
}
