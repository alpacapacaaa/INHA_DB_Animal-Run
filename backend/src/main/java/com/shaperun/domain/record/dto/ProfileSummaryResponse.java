package com.shaperun.domain.record.dto;

import lombok.Getter;

@Getter
public class ProfileSummaryResponse {

    private final Long runCount;
    private final Double totalDistance;

    public ProfileSummaryResponse(
        Long runCount,
        Double totalDistance
    ) {
        this.runCount = runCount;
        this.totalDistance = totalDistance;
    }
}
