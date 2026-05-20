package com.shaperun.domain.course.dto.request;

import jakarta.validation.constraints.NotNull;

public record CourseLikeRequest(

        @NotNull
        Long userId,

        @NotNull
        Long courseId
) {
}
