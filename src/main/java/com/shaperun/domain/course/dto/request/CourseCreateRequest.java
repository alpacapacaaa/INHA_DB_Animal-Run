package com.shaperun.domain.course.dto.request;

import jakarta.validation.constraints.*;

public record CourseCreateRequest(

        @NotBlank
        String userId,

        @NotNull
        Long recordId,

        @NotBlank
        String name,

        @NotBlank
        String shape,

        @NotBlank
        String description,

        @NotNull
        @Min(1)
        @Max(5)
        Integer difficulty
) {
}