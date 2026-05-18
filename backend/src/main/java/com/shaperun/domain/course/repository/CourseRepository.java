package com.shaperun.domain.course.repository;

import com.shaperun.domain.course.dto.projection.CourseDetailProjection;
import com.shaperun.domain.course.dto.projection.CourseSearchProjection;
import com.shaperun.domain.course.entity.Course;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface CourseRepository extends JpaRepository<Course, Long> {

    //코스 등록
    @Modifying
    @Query(value = """
        INSERT INTO courses (
            user_id, record_id, name, shape, description, difficulty, gps_data, distance, region
        )
        SELECT
            :userId, r.record_id, :name, :shape, :description, :difficulty, r.gps_data, r.distance, r.region
        FROM records r
        WHERE r.record_id = :recordId
        """, nativeQuery = true)
    Integer insertCourse(
            @Param("name") String name,
            @Param("shape") String shape,
            @Param("description") String description,
            @Param("difficulty") Integer difficulty,
            @Param("userId") String userId,
            @Param("recordId") Long recordId
    );

    //코스 삭제
    @Modifying
    @Query("""
        DELETE FROM Course
        WHERE id = :courseId
    """)
    void deleteCourse(@Param("courseId") Long courseId);

    //코스 검색
    @Query(value = """
    SELECT
        id, name, gps_data, shape, region, run_count, distance, likes, grade_by_user
    FROM courses
    WHERE
        (:region IS NULL OR region = :region)
    AND (:shape IS NULL OR shape = :shape)
    AND (:name IS NULL OR name LIKE CONCAT('%', :name, '%'))
    AND (:difficulty IS NULL OR difficulty = :difficulty)
    AND (:distance IS NULL OR distance <= :distance)
    ORDER BY
        CASE
            WHEN :sort = 'likes' THEN likes
        END DESC,
        id DESC
            """,nativeQuery = true)
    Page<CourseSearchProjection> findCourses(
            @Param("region") String region,
            @Param("shape") String shape,
            @Param("name") String name,
            @Param("difficulty") Integer difficulty,
            @Param("distance") Double distance,
            @Param("sort") String sort,
            Pageable pageable
    );

    //코스 상세 조회
    @Query(value = """
            SELECT
                gps_data, distance, difficulty, description, grade_by_official, grade_by_user
            FROM courses
            WHERE id = :courseId
        """, nativeQuery = true)
    Optional<CourseDetailProjection> findCourseDetail(
            @Param("courseId") Long courseId
    );
}
