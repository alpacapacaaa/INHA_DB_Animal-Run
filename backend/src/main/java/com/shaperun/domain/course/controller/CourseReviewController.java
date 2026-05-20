package com.shaperun.domain.course.controller;

import com.shaperun.domain.course.dto.request.CourseReviewRequest;
import com.shaperun.domain.course.dto.request.CourseReviewUpdateRequest;
import com.shaperun.domain.course.dto.response.CourseReviewResponse;
import com.shaperun.domain.course.service.CourseReviewService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/course-reviews")
@RequiredArgsConstructor
public class CourseReviewController {

    private final CourseReviewService courseReviewService;

    // 리뷰 작성
    @PostMapping
    public ResponseEntity<String> createReview(
            @Valid @RequestBody CourseReviewRequest request
    ) {

        courseReviewService.createReview(request);

        return ResponseEntity.ok(
                "리뷰가 성공적으로 작성되었습니다."
        );
    }

    // 리뷰 삭제
    @DeleteMapping("/{reviewId}")
    public ResponseEntity<String> deleteReview(
            @PathVariable Long reviewId,
            @RequestParam Long userId
    ) {

        courseReviewService.deleteReview(reviewId, userId);

        return ResponseEntity.ok(
                "리뷰가 삭제되었습니다."
        );
    }

    // 리뷰 조회
    @GetMapping("/{courseId}")
    public ResponseEntity<Page<CourseReviewResponse>> getReviews(
            @PathVariable Long courseId,

            @RequestParam(defaultValue = "0")
            int page,

            @RequestParam(defaultValue = "10")
            int size
    ) {

        Page<CourseReviewResponse> reviews =
                courseReviewService.getReviews(
                        courseId,
                        page,
                        size
                );

        return ResponseEntity.ok(reviews);
    }

    //리뷰 수정
    @PatchMapping("/{reviewId}")
    public ResponseEntity<String> updateReview(
            @PathVariable Long reviewId,

            @Valid
            @RequestBody
            CourseReviewUpdateRequest request
    ) {

        courseReviewService.updateReview(
                reviewId,
                request
        );

        return ResponseEntity.ok(
                "리뷰가 수정되었습니다."
        );
    }
}
