package com.shaperun.domain.course.controller;

import com.shaperun.domain.course.service.CourseLikeService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/course-likes")
@RequiredArgsConstructor
public class CourseLikeController {

    private final CourseLikeService courseLikeService;

    @PostMapping("/{courseId}")
    public ResponseEntity<String> toggleLike(
        @PathVariable Long courseId
    ) {
        boolean liked = courseLikeService.toggleLike(courseId);

        if (liked) {
            return ResponseEntity.ok("코스 좋아요가 완료되었습니다.");
        }

        return ResponseEntity.ok("코스 좋아요가 취소되었습니다.");
    }
}
