package com.shaperun.domain.course.dto.request;

import jakarta.validation.constraints.*;

public record CourseReviewUpdateRequest(

        @NotBlank
        String userId,

        @NotNull
        @Min(1)
        @Max(5)
        Integer grade,

        @NotBlank
        @Size(max = 500)
        String content
) {
}
