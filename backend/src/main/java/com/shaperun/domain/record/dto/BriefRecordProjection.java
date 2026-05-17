package com.shaperun.domain.record.dto;

import java.time.LocalDateTime;

    public interface BriefRecordProjection {
        Long getId();
        String getName();
        String getGpsData();
        LocalDateTime getStartTime();
        Double getDistance();
        Integer getAveragePace();
        Integer getElapsedTime();
    }
