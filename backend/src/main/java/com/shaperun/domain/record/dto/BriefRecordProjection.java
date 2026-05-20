package com.shaperun.domain.record.dto;

import java.time.LocalDateTime;

public interface BriefRecordProjection {
    Long getId();

    String getName();

    LocalDateTime getStartTime();

    Double getDistance();

    Integer getAveragePace();
}
