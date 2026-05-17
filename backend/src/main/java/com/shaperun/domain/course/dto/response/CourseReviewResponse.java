package com.shaperun.domain.course.dto.response;

import com.shaperun.domain.course.entity.CourseReview;
import lombok.Getter;

import java.time.LocalDate;

@Getter
public class CourseReviewResponse {

    private final Long reviewId;

    private final String userId;

    private final Integer grade;

    private final String content;

    private final LocalDate reviewedDate;

    public CourseReviewResponse(CourseReview review) {
        this.reviewId = review.getId();
        this.userId = review.getUserId();
        this.grade = review.getGrade();
        this.content = review.getContent();
        this.reviewedDate = review.getReviewedDate();
    }
}
