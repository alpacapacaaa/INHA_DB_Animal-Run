package com.shaperun.domain.course.service;

import com.shaperun.domain.course.dto.projection.CourseDetailProjection;
import com.shaperun.domain.course.dto.projection.CourseSearchProjection;
import com.shaperun.domain.course.dto.request.CourseCreateRequest;
import com.shaperun.domain.course.dto.request.CourseDetailRequest;
import com.shaperun.domain.course.dto.request.CourseFindRequest;
import com.shaperun.domain.course.dto.response.CourseFindResponse;
import com.shaperun.domain.course.dto.response.CourseDetailResponse;
import com.shaperun.domain.course.repository.CourseRepository;
import com.shaperun.global.common.GpsConverter;
import com.shaperun.global.jwt.UserProvider;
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
    private final GpsConverter gpsConverter;
    private final UserProvider userProvider;
    // 코스 등록
    @Transactional
    public void insertCourse(CourseCreateRequest request) {
        Long userId = userProvider.getUserId();

        Integer result = courseRepository.insertCourse(
                userId,
                request.recordId(),
                request.name(),
                request.shape(),
                request.description(),
                request.caution(),
                request.isOfficial()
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
                request.getDistance(),
                request.getSort(),
                request.getLatitude(),
                request.getLongitude(),
                request.getLikesFilter(),
                request.getIsOfficial(),
                pageable
        );

        return coursePage.map(projection ->
            new CourseFindResponse(projection, gpsConverter)
        );
    }

    // 코스 상세 조회
    @Transactional(readOnly = true)
    public CourseDetailResponse getCourseDetail(CourseDetailRequest request) {

        CourseDetailProjection projection = courseRepository.findCourseDetail(
            request.id(),
            request.latitude(),
            request.longitude()
        ).orElseThrow(() ->
            new IllegalArgumentException("존재하지 않는 코스입니다. ID: " + request.id())
        );

        return new CourseDetailResponse(projection, gpsConverter);
    }

    @Transactional(readOnly = true)
    public Page<CourseFindResponse> getMyCourses(Pageable pageable) {

        Long userId = userProvider.getUserId();

        Page<CourseSearchProjection> coursePage =
            courseRepository.findMyCourses(userId, pageable);

        return coursePage.map(projection ->
            new CourseFindResponse(projection, gpsConverter)
        );
    }

    // 코스 삭제
    @Transactional
    public void deleteCourse(Long courseId) {
        Integer result = courseRepository.deleteCourse(courseId);
        if (result == 0) {
            throw new IllegalArgumentException("삭제하려는 코스가 존재하지 않습니다. ID: " + courseId);
        }
    }

    //내부 함수

}
