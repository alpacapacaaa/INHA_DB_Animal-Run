package com.shaperun.domain.course.dto.request;

import jakarta.validation.constraints.*;

public record CourseReviewRequest(

        @NotBlank
        String userId,

        @NotNull
        Long courseId,

        @NotNull
        @Min(1)
        @Max(5)
        Integer grade,

        @NotBlank
        @Size(max = 1000)
        String content
) {
}