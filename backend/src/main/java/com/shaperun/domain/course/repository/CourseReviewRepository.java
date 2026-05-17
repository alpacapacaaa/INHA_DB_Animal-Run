package com.shaperun.domain.course.repository;

import com.shaperun.domain.course.entity.CourseReview;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;

public interface CourseReviewRepository
        extends JpaRepository<CourseReview, Long> {

    Page<CourseReview> findByCourseId(
            Long courseId,
            Pageable pageable
    );

    Optional<CourseReview> findByUserIdAndCourseId(
            String userId,
            Long courseId
    );

    @Query("""
    SELECT AVG(grade)
    FROM CourseReview
    WHERE course.id = :courseId
""")
    Double calculateAverageGrade(Long courseId);
}
