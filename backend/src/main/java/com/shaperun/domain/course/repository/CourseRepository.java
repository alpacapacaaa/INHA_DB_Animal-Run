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
        user_id,
        record_id,
        name,
        shape,
        description,
        gps_data,
        distance,
        region,
        start_point,
        likes,
        run_count,
        caution,
        is_official,
        grade_by_official,
        grade_by_user
    )
    SELECT
        :userId,
        r.record_id,
        :name,
        :shape,
        :description,
        r.gps_data,
        r.distance,
        r.region,
        r.start_point,
        0,
        0,
        :caution,
        :isOfficial,
        0.0,
        0.0
    FROM records r
    WHERE r.record_id = :recordId
    """, nativeQuery = true)
    Integer insertCourse(
        @Param("userId") Long userId,
        @Param("recordId") Long recordId,
        @Param("name") String name,
        @Param("shape") String shape,
        @Param("description") String description,
        @Param("caution") String caution,
        @Param("isOfficial") Boolean isOfficial
    );

    //코스 삭제
    @Modifying
    @Query("""
        DELETE FROM Course
        WHERE id = :courseId
    """)
    Integer deleteCourse(@Param("courseId") Long courseId);

    //코스 검색
    @Query(value = """
    SELECT
        course_id AS id,
        name AS name,
        gps_data AS gpsData,
        region AS region,
        distance AS distance,
        likes AS likes,
        is_official AS isOfficial,
        run_count AS runCount,
        CASE
            WHEN :latitude IS NOT NULL AND :longitude IS NOT NULL THEN
                ST_DistanceSphere(
                    start_point,
                    ST_SetSRID(ST_MakePoint(:longitude, :latitude), 4326)
                )
            ELSE NULL
        END AS distanceFromUser
    FROM courses
    WHERE
        (:region IS NULL OR region = :region)
    AND (:shape IS NULL OR shape = :shape)
    AND (:distance IS NULL OR distance <= :distance)
    AND (:likesFilter IS NULL OR likes >= :likesFilter)
    AND (:isOfficial IS NULL OR is_official = :isOfficial)
    ORDER BY
        CASE
            WHEN :sort = 'distance'
                 AND :latitude IS NOT NULL
                 AND :longitude IS NOT NULL
            THEN ST_DistanceSphere(
                    start_point,
                    ST_SetSRID(ST_MakePoint(:longitude, :latitude), 4326)
                 )
        END ASC,
        CASE WHEN :sort = 'likes' THEN likes END DESC,
        CASE WHEN :sort = 'latest' THEN course_id END DESC,
        course_id DESC
    """, countQuery = """
    SELECT COUNT(*)
    FROM courses
    WHERE
        (:region IS NULL OR region = :region)
    AND (:shape IS NULL OR shape = :shape)
    AND (:distance IS NULL OR distance <= :distance)
    AND (:likesFilter IS NULL OR likes >= :likesFilter)
    AND (:isOfficial IS NULL OR is_official = :isOfficial)
    """, nativeQuery = true)
    Page<CourseSearchProjection> findCourses(
            @Param("region") String region,
            @Param("shape") String shape,
            @Param("distance") Double distance,
            @Param("sort") String sort,
            @Param("latitude") Double latitude,
            @Param("longitude") Double longitude,
            @Param("likesFilter") Integer likesFilter,
            @Param("isOfficial") Boolean isOfficial,
            Pageable pageable
    );

    //코스 상세 조회
    @Query(value = """
    SELECT
        course_id AS id,
        name,
        region,
        gps_data AS gpsData,
        distance AS distance,
        description,
        likes,
        run_count AS runCount,
        caution,
        is_official AS isOfficial,
        CASE
            WHEN :latitude IS NOT NULL AND :longitude IS NOT NULL THEN
                ST_DistanceSphere(
                    start_point,
                    ST_SetSRID(ST_MakePoint(:longitude, :latitude), 4326)
                )
            ELSE NULL
        END AS distanceFromUser
    FROM courses
    WHERE course_id = :id
    """, nativeQuery = true)
    Optional<CourseDetailProjection> findCourseDetail(
        @Param("id") Long id,
        @Param("latitude") Double latitude,
        @Param("longitude") Double longitude
    );

    @Query(value = """
    SELECT
        course_id AS id,
        name AS name,
        gps_data AS gpsData,
        region AS region,
        distance AS distance,
        likes AS likes,
        is_official AS isOfficial,
        run_count AS runCount
    FROM courses
    WHERE user_id = :userId
    ORDER BY course_id DESC
    """,
        countQuery = """
    SELECT COUNT(*)
    FROM courses
    WHERE user_id = :userId
    """,
        nativeQuery = true)
    Page<CourseSearchProjection> findMyCourses(
        @Param("userId") Long userId,
        Pageable pageable
    );

    //runCount 업데이트
    @Modifying
    @Query(value = """
    UPDATE courses
    SET run_count = run_count + 1
    WHERE course_id = :courseId
    """, nativeQuery = true)
    void increaseRunCount(@Param("courseId") Long courseId);
}
