package com.shaperun.global.common;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDateTime;

public record GpsRequest(

    @NotNull(message = "위도(latitude)는 필수입니다.")
    @DecimalMin(value = "-90.0", message = "위도는 -90 이상이어야 합니다.")
    @DecimalMax(value = "90.0", message = "위도는 90 이하여야 합니다.")
    Double latitude,

    @NotNull(message = "경도(longitude)는 필수입니다.")
    @DecimalMin(value = "-180.0", message = "경도는 -180 이상이어야 합니다.")
    @DecimalMax(value = "180.0", message = "경도는 180 이하여야 합니다.")
    Double longitude,

    @NotNull(message = "타임스탬프는 필수입니다.")
    LocalDateTime timestamp
) {

}
