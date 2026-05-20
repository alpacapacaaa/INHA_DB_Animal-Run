package com.shaperun.domain.course.service;

import com.shaperun.domain.course.dto.request.CourseLikeRequest;
import com.shaperun.domain.course.entity.Course;
import com.shaperun.domain.course.entity.CourseLike;
import com.shaperun.domain.course.repository.CourseLikeRepository;
import com.shaperun.domain.course.repository.CourseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class CourseLikeService {

    private final CourseRepository courseRepository;
    private final CourseLikeRepository courseLikeRepository;

    @Transactional
    public boolean toggleLike(CourseLikeRequest request) {

        Course course = courseRepository.findById(request.courseId())
            .orElseThrow(() ->
                new IllegalArgumentException(
                    "존재하지 않는 코스입니다. ID: "
                        + request.courseId()
                )
            );

        return courseLikeRepository.findByUserIdAndCourseId(
            request.userId(),
            request.courseId()
        ).map(courseLike -> {
            courseLikeRepository.delete(courseLike);
            course.decreaseLikes();
            return false;
        }).orElseGet(() -> {
            CourseLike courseLike = CourseLike.builder()
                .userId(request.userId())
                .course(course)
                .build();

            courseLikeRepository.save(courseLike);
            course.increaseLikes();
            return true;
        });
    }
}
