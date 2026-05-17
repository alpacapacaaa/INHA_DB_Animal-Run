package com.shaperun.domain.course.controller;

import com.shaperun.domain.course.dto.request.CourseLikeRequest;
import com.shaperun.domain.course.service.CourseLikeService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/course-likes")
@RequiredArgsConstructor
public class CourseLikeController {

    private final CourseLikeService courseLikeService;

    // 좋아요
    @PostMapping
    public ResponseEntity<String> likeCourse(
            @Valid @RequestBody CourseLikeRequest request
    ) {

        courseLikeService.likeCourse(request);

        return ResponseEntity.ok(
                "코스 좋아요가 완료되었습니다."
        );
    }

    // 좋아요 취소
    @DeleteMapping
    public ResponseEntity<String> unlikeCourse(
            @Valid @RequestBody CourseLikeRequest request
    ) {

        courseLikeService.unlikeCourse(request);

        return ResponseEntity.ok(
                "코스 좋아요가 취소되었습니다."
        );
    }
}
