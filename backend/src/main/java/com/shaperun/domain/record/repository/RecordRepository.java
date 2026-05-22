package com.shaperun.domain.record.repository;

import com.shaperun.domain.record.dto.BriefRecordProjection;
import com.shaperun.domain.record.dto.ProfileSummaryProjection;
import com.shaperun.domain.record.entity.Record;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

// JpaRepository<연결할 Entity 이름, 그 Entity의 PK(기본키) 타입>
public interface RecordRepository extends JpaRepository<Record, Long> {

    //date와 일치하는 러닝 기록 List형태로 return, :는 sql 인젝션을 막기 위해 사용
    //러닝  목록
    @Query(value = """
            SELECT
                record_id AS id,
                start_time AS startTime, distance,
                average_pace AS averagePace,
                elapsed_time AS elapsedTime
            FROM records
            WHERE user_id = :userId
              AND start_time >= :startDate
              AND start_time <= :endDate
            ORDER BY record_id DESC
            """,
            countQuery = "SELECT count(*) FROM records WHERE user_id = :userId AND" +
                " start_time >= :startDate AND start_time <= :endDate",
            nativeQuery = true)
    Page<BriefRecordProjection> findRecordsByDate(
            @Param("userId") Long userId,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate,
            Pageable pageable
    );

    //userId와 일치하는 user의 러닝 기록 List 형태로 return
    @Query(value = """
            SELECT
                record_id AS id,
                name AS name,
                start_time AS startTime,
                distance AS distance,
                average_pace AS averagePace
            FROM records
            WHERE user_id = :userId
            ORDER BY start_time DESC
            """,
            countQuery = "SELECT count(*) FROM records WHERE user_id = :userId",
            nativeQuery = true)
    Page<BriefRecordProjection> findRecordsByUserId(@Param("userId") Long userId, Pageable pageable);

    //기록 삽입
    @Modifying
    @Query(value = "INSERT INTO records (user_id, course_id, crew_id, name," +
        " start_time, average_pace, average_heart_rate, distance," +
        " elapsed_time, running_shoes, calories, start_point, gps_data, region, segment_paces) " +
            "VALUES (:userId, :courseId, :crewId, :name, :startTime, " +
        ":averagePace, :averageHeartRate, :distance, :elapsedTime," +
        ":runningShoes, :calories, ST_SetSRID(ST_MakePoint(:longitude, :latitude), 4326)," +
        " :gpsData, :region, :segmentPaces)",
            nativeQuery = true)
    Integer insertRecord(
        @Param("userId") Long userId,
        @Param("courseId") Long courseId, // 없으면 null
        @Param("crewId") Long crewId,     // 없으면 null
        @Param("name") String name,
        @Param("startTime") LocalDateTime startTime,
        @Param("averagePace") Integer averagePace, //초 단위 저장
        @Param("averageHeartRate") Integer averageHeartRate,
        @Param("distance") Double distance,
        @Param("elapsedTime") Integer elapsedTime,
        @Param("runningShoes") String runningShoes,
        @Param("calories") Integer calories,
        @Param("longitude") Double longitude,
        @Param("latitude") Double latitude,
        @Param("gpsData") String gpsData,
        @Param("region") String region,
        @Param("segmentPaces") String segmentPaces
    );

    //기록 삭제
    @Modifying
    @Query(value="DELETE FROM records WHERE record_id = :id",
            nativeQuery = true)
    Integer deleteRecord(
            @Param("id") Long id
    );

    //기록 상세 조회
    @Query(value = """
        SELECT *
        FROM records
        WHERE record_id = :id
        """,
        nativeQuery = true)
    Optional<Record> findRecordDetail(@Param("id") Long id);

    @Query(value = "SELECT MAX(record_id) FROM records WHERE user_id = :userId", nativeQuery = true)
    Long findMaxRecordIdByUserId(@Param("userId") Long userId);

    @Query("SELECT r FROM Record r WHERE r.userId = :userId ORDER BY r.startTime DESC")
    List<Record> findAllByUserId(@Param("userId") Long userId);

    @Query("SELECT COALESCE(AVG(r.averagePace), 0) FROM Record r WHERE r.userId = :userId")
    double avgAveragePaceByUserId(@Param("userId") Long userId);

    //runCount, totalDistance
    @Query(value = """
    SELECT
        COUNT(*) AS runCount,
        COALESCE(SUM(distance), 0) AS totalDistance
    FROM records
    WHERE user_id = :userId
      AND (
            :period = 'ALL'
         OR (:period = 'DAILY'
             AND start_time >= CURRENT_DATE
             AND start_time < CURRENT_DATE + INTERVAL '1 day')
         OR (:period = 'WEEKLY'
             AND start_time >= date_trunc('week', CURRENT_DATE)
             AND start_time < date_trunc('week', CURRENT_DATE) + INTERVAL '1 week')
         OR (:period = 'MONTHLY'
             AND start_time >= date_trunc('month', CURRENT_DATE)
             AND start_time < date_trunc('month', CURRENT_DATE) + INTERVAL '1 month')
         OR (:period = 'YEARLY'
             AND start_time >= date_trunc('year', CURRENT_DATE)
             AND start_time < date_trunc('year', CURRENT_DATE) + INTERVAL '1 year')
      )
    """, nativeQuery = true)
    ProfileSummaryProjection findProfileSummary(
        @Param("userId") Long userId,
        @Param("period") String period
    );
}

