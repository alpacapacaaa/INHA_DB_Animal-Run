package com.shaperun.domain.course.service;

import com.shaperun.domain.course.dto.*;
import com.shaperun.domain.course.dto.projection.CourseDetailProjection;
import com.shaperun.domain.course.dto.projection.CourseSearchProjection;
import com.shaperun.domain.course.dto.request.CourseCreateRequest;
import com.shaperun.domain.course.dto.request.CourseFindRequest;
import com.shaperun.domain.course.dto.response.CourseFindResponse;
import com.shaperun.domain.course.dto.response.CourseDetailResponse;
import com.shaperun.domain.course.repository.CourseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class CourseService {

    private final CourseRepository courseRepository;
    // 코스 등록
    @Transactional
    public void insertCourse(CourseCreateRequest request) {

        Integer result = courseRepository.insertCourse(
                request.name(),
                request.shape(),
                request.description(),
                request.difficulty(),
                request.userId(),
                request.recordId()
        );

        if (result == 0) {
            throw new IllegalArgumentException("존재하지 않는 러닝 기록입니다. ID: " + request.recordId());
        }
    }

    // 코스 검색
    @Transactional(readOnly = true)
    public Page<CourseFindResponse> getCourses(CourseFindRequest request) {

        Pageable pageable = PageRequest.of(request.getPage(), request.getSize());

        Page<CourseSearchProjection> coursePage = courseRepository.findCourses(
                request.getRegion(),
                request.getShape(),
                request.getName(),
                request.getDifficulty(),
                request.getDistance(),
                request.getSort(),
                pageable
        );

        return coursePage.map(CourseFindResponse::new);
    }

    // 코스 상세 조회
    @Transactional(readOnly = true)
    public CourseDetailResponse getCourseDetail(Long courseId) {

        CourseDetailProjection projection = courseRepository.findCourseDetail(courseId)
                .orElseThrow(() ->
                        new IllegalArgumentException("존재하지 않는 코스입니다. ID: " + courseId)
                );

        return new CourseDetailResponse(projection);
    }

    // 코스 삭제
    @Transactional
    public void deleteCourse(Long courseId) {

        if (!courseRepository.existsById(courseId)) {
            throw new IllegalArgumentException("삭제하려는 코스가 존재하지 않습니다. ID: " + courseId);
        }

        courseRepository.deleteCourse(courseId);
    }
}