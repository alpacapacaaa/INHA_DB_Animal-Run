package com.shaperun.domain.record.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

public record BriefRecordRequest(
        @NotNull(message = "유저 ID는 필수입니다.")
        Long userId,

        @PositiveOrZero(message = "page는 0 이상이어야 합니다.")
        int page,
        int size,
        PeriodType period
) {
    public BriefRecordRequest {
        if (size <= 0) {
            size = 10;
        } // 기본 페이지 크기
        if (period == null) {
            period = PeriodType.ALL; // 기본값 ALL
        }
    }

}
