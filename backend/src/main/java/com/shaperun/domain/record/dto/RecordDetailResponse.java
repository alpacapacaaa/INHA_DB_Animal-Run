package com.shaperun.domain.record.dto;

import com.shaperun.domain.record.entity.Record;

import java.time.LocalDateTime;

public record RecordDetailResponse(
        Long id,
        Long courseId,
        Long crewId,
        LocalDateTime startTime,
        Integer averagePace,
        Integer averageHeartRate,
        Double distance,
        Integer cadence,
        Integer elapsedTime,
        Double altitudeChange,
        String runningShoes,
        Integer calories,
        String gpsData,
        String memo
) {
    public RecordDetailResponse(Record record) {
        this(
                record.getId(),
                record.getCourseId(),
                record.getCrewId(),
                record.getStartTime(),
                record.getAveragePace(),
                record.getAverageHeartRate(),
                record.getDistance(),
                record.getCadence(),
                record.getElapsedTime(),
                record.getAltitudeChange(),
                record.getRunningShoes(),
                record.getCalories(),
                record.getGpsData() != null ? record.getGpsData().toText() : null,
                record.getMemo()
        );
    }
}
