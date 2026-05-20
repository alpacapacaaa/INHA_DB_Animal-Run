package com.shaperun.domain.course.service;

import com.shaperun.domain.course.dto.request.CourseLikeRequest;
import com.shaperun.domain.course.entity.Course;
import com.shaperun.domain.course.entity.CourseLike;
import com.shaperun.domain.course.repository.CourseLikeRepository;
import com.shaperun.domain.course.repository.CourseRepository;
import com.shaperun.global.jwt.UserProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class CourseLikeService {

    private final CourseRepository courseRepository;
    private final CourseLikeRepository courseLikeRepository;
    private final UserProvider UserProvider;

    @Transactional
    public boolean toggleLike(CourseLikeRequest request) {
        Long userId = UserProvider.getUserId();

        Course course = courseRepository.findById(request.courseId())
            .orElseThrow(() ->
                new IllegalArgumentException(
                    "존재하지 않는 코스입니다. ID: "
                        + request.courseId()
                )
            );

        return courseLikeRepository.findByUserIdAndCourseId(
            userId,
            request.courseId()
        ).map(courseLike -> {
            courseLikeRepository.delete(courseLike);
            course.decreaseLikes();
            return false;
        }).orElseGet(() -> {
            CourseLike courseLike = CourseLike.builder()
                .userId(userId)
                .course(course)
                .build();

            courseLikeRepository.save(courseLike);
            course.increaseLikes();
            return true;
        });
    }
}
