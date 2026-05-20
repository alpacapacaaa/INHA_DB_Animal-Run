package com.shaperun.domain.record.dto;

import com.shaperun.global.common.GpsRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;
import java.util.List;

public record RecordRequest(
        @NotNull(message = "유저 ID는 필수입니다.")
        Long userId,

        Long courseId,
        Long crewId,

        String name,
        @NotNull(message = "러닝 시작 시간은 필수입니다.")
        LocalDateTime startTime,

        @NotNull(message = "평균 페이스는 필수입니다.")
        @Positive(message = "페이스는 0보다 커야 합니다.")
        Integer averagePace,

        Integer averageHeartRate,

        @NotNull(message = "러닝 거리는 필수입니다.")
        @Positive(message = "거리는 0보다 커야 합니다.")
        Double distance,                    //backEnd계산으로 이동

        @NotNull(message = "러닝 시간은 필수입니다.")
        @Positive(message = "러닝 시간은 0보다 커야 합니다.")
        Integer elapsedTime,

        String runningShoes,

        @NotNull(message = "소모 칼로리는 필수입니다.")
        @PositiveOrZero(message = "칼로리는 0 이상이어야 합니다.")
        Integer calories,

        @NotEmpty(message = "GPS 데이터는 필수입니다.")
        @Size(min = 2, message = "GPS 데이터는 최소 2개 이상이어야 합니다.")
        List<@Valid GpsRequest> gpsData,

        String memo
) {


}
