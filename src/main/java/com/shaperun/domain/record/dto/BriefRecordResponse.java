package com.shaperun.domain.record.dto;

import com.shaperun.domain.record.dto.BriefRecordProjection;
import java.time.LocalDateTime;

public record BriefRecordResponse(
        Long id,
        String name,
        String gpsData,
        LocalDateTime startTime,
        Double distance,
        Integer averagePace,
        Integer elapsedTime
) {
    // 🌟 깎아온 DB 그릇(Projection)을 던져주면 DTO 상자로 쏙 옮겨 담는 마법의 생성자
    public BriefRecordResponse(BriefRecordProjection projection) {
        this(
                projection.getId(),
                projection.getName(),
                projection.getGpsData(),
                projection.getStartTime(),
                projection.getDistance(),
                projection.getAveragePace(),
                projection.getElapsedTime()
        );
    }
}