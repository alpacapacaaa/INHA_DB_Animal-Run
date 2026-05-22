package com.shaperun.domain.record.dto;

import com.shaperun.global.common.BriefGpsResponse;

import java.time.LocalDateTime;
import java.util.List;

public record RecordDetailResponse(
        Long id,
        Long courseId,
        Long crewId,
        String name,
        LocalDateTime startTime,
        Integer averagePace,
        Double distance,
        Integer elapsedTime,
        String runningShoes,
        Integer calories,
        List<BriefGpsResponse> gpsData,
        String region,
        List<Integer> segmentPaces,
        Integer fastestPace,
        Integer slowestPace
) {

}
