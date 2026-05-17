package com.shaperun.domain.record.dto;

import com.shaperun.domain.record.entity.Record;

import java.time.LocalDateTime;

public record RecordResponse(
        Long id,
        String gps_data,
        String name,
        LocalDateTime startTime,
        Double distance,
        Integer elapsedTime,
        Integer averagePace
) {
    public RecordResponse(Record record) {
        this(
                record.getId(),
                record.getGpsData() != null ? record.getGpsData().toText() : null,
                record.getName(),
                record.getStartTime(),
                record.getDistance(),
                record.getElapsedTime(),
                record.getAveragePace()
        );
    }
}

