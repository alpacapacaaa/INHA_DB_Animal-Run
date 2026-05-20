package com.shaperun.domain.course.controller;

import com.shaperun.domain.course.dto.request.CourseLikeRequest;
import com.shaperun.domain.course.service.CourseLikeService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.shaperun.global.jwt.UserProvider;

@RestController
@RequestMapping("/api/course-likes")
@RequiredArgsConstructor
public class CourseLikeController {

    private final CourseLikeService courseLikeService;

    @PostMapping
    public ResponseEntity<String> toggleLike(
        @Valid @RequestBody CourseLikeRequest request
    ) {
        boolean liked = courseLikeService.toggleLike(request);

        if (liked) {
            return ResponseEntity.ok("코스 좋아요가 완료되었습니다.");
        }

        return ResponseEntity.ok("코스 좋아요가 취소되었습니다.");
    }
}
