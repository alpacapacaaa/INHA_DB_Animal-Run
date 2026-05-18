package com.shaperun.domain.course.dto.request;


import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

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
