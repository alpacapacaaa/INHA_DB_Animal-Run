package com.shaperun.domain.course.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record CourseCreateRequest(

        @NotNull
        Long recordId,

        @NotBlank
        String name,

        @NotBlank
        String shape,

        String description,
        String caution,

        @NotNull
        Boolean isOfficial
) {
}
