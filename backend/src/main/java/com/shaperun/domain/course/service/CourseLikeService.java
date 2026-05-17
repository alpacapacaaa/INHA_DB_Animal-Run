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

    // 좋아요
    @Transactional
    public void likeCourse(CourseLikeRequest request) {

        boolean alreadyLiked =
                courseLikeRepository.existsByUserIdAndCourse_Id(
                        request.userId(),
                        request.courseId()
                );

        if (alreadyLiked) {
            throw new IllegalArgumentException(
                    "이미 좋아요를 누른 코스입니다."
            );
        }

        Course course = courseRepository.findById(request.courseId())
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "존재하지 않는 코스입니다. ID: "
                                        + request.courseId()
                        )
                );

        CourseLike courseLike = CourseLike.builder()
                .userId(request.userId())
                .course(course)
                .build();

        courseLikeRepository.save(courseLike);

        course.increaseLikes();
    }

    // 좋아요 취소
    @Transactional
    public void unlikeCourse(CourseLikeRequest request) {

        CourseLike courseLike =
                courseLikeRepository.findByUserIdAndCourse_Id(
                        request.userId(),
                        request.courseId()
                ).orElseThrow(() ->
                        new IllegalArgumentException(
                                "좋아요를 누르지 않은 코스입니다."
                        )
                );

        Course course = courseLike.getCourse();

        courseLikeRepository.delete(courseLike);

        course.decreaseLikes();
    }

}
