package com.shaperun.domain.course.repository;

import com.shaperun.domain.course.entity.CourseLike;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface CourseLikeRepository extends JpaRepository<CourseLike, Long> {

    Optional<CourseLike> findByUserIdAndCourseId(
            Long userId,
            Long courseId
    );
}
