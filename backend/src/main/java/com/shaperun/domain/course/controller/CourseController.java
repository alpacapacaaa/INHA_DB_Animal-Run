package com.shaperun.domain.course.controller;

import com.shaperun.domain.course.dto.request.CourseCreateRequest;
import com.shaperun.domain.course.dto.request.CourseDetailRequest;
import com.shaperun.domain.course.dto.request.CourseFindRequest;
import com.shaperun.domain.course.dto.response.CourseDetailResponse;
import com.shaperun.domain.course.dto.response.CourseFindResponse;
import com.shaperun.domain.course.service.CourseService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/courses")
@RequiredArgsConstructor
public class CourseController {

    private final CourseService courseService;

    // 코스 등록
    @PostMapping
    public ResponseEntity<String> insertCourse(
            @Valid @RequestBody CourseCreateRequest request
    ) {
        courseService.insertCourse(request);

        return ResponseEntity.ok("코스가 성공적으로 등록되었습니다!");
    }

    // 코스 검색
    @GetMapping
    public ResponseEntity<Page<CourseFindResponse>> getCourses(
            @Valid CourseFindRequest request
    ) {
        Page<CourseFindResponse> courses = courseService.getCourses(request);

        return ResponseEntity.ok(courses);
    }

    @GetMapping("/my")
    public ResponseEntity<Page<CourseFindResponse>> getMyCourses(
        @PageableDefault(size = 10) Pageable pageable
    ) {
        Page<CourseFindResponse> response =
            courseService.getMyCourses(pageable);

        return ResponseEntity.ok(response);
    }

    // 코스 상세 조회
    @GetMapping("/{courseId}")
    public ResponseEntity<CourseDetailResponse> getCourseDetail(
        @PathVariable Long courseId,
        @RequestParam Double latitude,
        @RequestParam Double longitude
    ) {
        CourseDetailRequest request = new CourseDetailRequest(
            courseId,
            latitude,
            longitude
        );

        CourseDetailResponse response   = courseService.getCourseDetail(request);

        return ResponseEntity.ok(response);
    }

    // 코스 삭제
    @DeleteMapping("/{courseId}")
    public ResponseEntity<Void> deleteCourse(
            @PathVariable Long courseId
    ) {
        courseService.deleteCourse(courseId);

        return ResponseEntity.noContent().build();
    }
}
