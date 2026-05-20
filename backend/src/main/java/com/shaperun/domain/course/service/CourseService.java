package com.shaperun.domain.course.service;

import com.shaperun.domain.course.dto.projection.CourseDetailProjection;
import com.shaperun.domain.course.dto.projection.CourseSearchProjection;
import com.shaperun.domain.course.dto.request.CourseCreateRequest;
import com.shaperun.domain.course.dto.request.CourseFindRequest;
import com.shaperun.domain.course.dto.response.CourseFindResponse;
import com.shaperun.domain.course.dto.response.CourseDetailResponse;
import com.shaperun.domain.course.entity.Course;
import com.shaperun.domain.course.repository.CourseRepository;
import com.shaperun.domain.record.dto.RecordDetailResponse;
import com.shaperun.global.common.BriefGpsResponse;
import com.shaperun.global.common.GpsConverter;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CourseService {

    private final CourseRepository courseRepository;
    private final GpsConverter gpsConverter;
    // 코스 등록
    @Transactional
    public void insertCourse(CourseCreateRequest request) {

        Integer result = courseRepository.insertCourse(
                request.name(),
                request.shape(),
                request.description(),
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
                request.getDistance(),
                request.getSort(),
                pageable
        );

        return coursePage.map(projection ->
            new CourseFindResponse(projection, gpsConverter)
        );
    }

    // 코스 상세 조회
    @Transactional(readOnly = true)
    public CourseDetailResponse getCourseDetail(Long courseId) {

        Course course = courseRepository.findCourseDetail(courseId)
            .orElseThrow(() ->
                new IllegalArgumentException("존재하지 않는 코스입니다. ID: " + courseId)
            );

        return new CourseDetailResponse(course, gpsConverter);
    }

    // 코스 삭제
    @Transactional
    public void deleteCourse(Long courseId) {

        if (!courseRepository.existsById(courseId)) {
            throw new IllegalArgumentException("삭제하려는 코스가 존재하지 않습니다. ID: " + courseId);
        }

        courseRepository.deleteCourse(courseId);
    }

    //출발 지점으로 지역 찾기
    public interface RegionFinder {
        String getRegion(double longitude, double latitude);
    }
}
