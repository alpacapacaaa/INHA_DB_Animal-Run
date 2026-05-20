package com.shaperun.domain.course.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record CourseCreateRequest(

        @NotNull
        Long userId,

        @NotNull
        Long recordId,

        @NotBlank
        String name,

        @NotBlank
        String shape,

        @NotBlank
        String description
) {
}
