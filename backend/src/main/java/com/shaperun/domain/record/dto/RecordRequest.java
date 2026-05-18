package com.shaperun.domain.record.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import java.time.LocalDateTime;

// 💡 class 대신 record를 쓰면 끝납니다!
public record RecordRequest(
        @NotNull(message = "유저 ID는 필수입니다.")
        String userId,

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
        Double distance,

        @NotNull(message = "케이던스는 필수입니다.")
        Integer cadence,

        @NotNull(message = "러닝 시간은 필수입니다.")
        @Positive(message = "러닝 시간은 0보다 커야 합니다.")
        Integer elapsedTime,

        Double altitudeChange,
        String runningShoes,

        @NotNull(message = "소모 칼로리는 필수입니다.")
        @PositiveOrZero(message = "칼로리는 0 이상이어야 합니다.")
        Integer calories,

        @NotNull(message = "GPS 경로는 필수입니다.")
        String gpsData,

        String memo
) {


}
