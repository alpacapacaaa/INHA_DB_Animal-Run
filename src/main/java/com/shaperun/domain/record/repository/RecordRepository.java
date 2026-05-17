package com.shaperun.domain.record.repository;

import com.shaperun.domain.record.dto.BriefRecordProjection;
import com.shaperun.domain.record.entity.Record;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

// JpaRepository<연결할 Entity 이름, 그 Entity의 PK(기본키) 타입>
public interface RecordRepository extends JpaRepository<Record, Long> {

    //date와 일치하는 러닝 기록 List형태로 return, :는 sql 인젝션을 막기 위해 사용
    @Query(value = """
            SELECT 
                id, name, gps_data, start_time, distance, average_pace, elapsed_time
            FROM records 
            WHERE user_id = :userId 
              AND start_time >= :startDate 
              AND start_time <= :endDate
            """,
            countQuery = "SELECT count(*) FROM records WHERE user_id = :userId AND start_time >= :startDate AND start_time <= :endDate",
            nativeQuery = true)
    Page<BriefRecordProjection> findRecordsByDate(
            @Param("userId") String id,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate,
            Pageable pageable
    );

    //userId와 일치하는 user의 러닝 기록 List 형태로 return
    @Query(value = "SELECT * FROM records WHERE user_id = :userId",
            countQuery = "SELECT count(*) FROM records WHERE user_id = :userId",
            nativeQuery = true)
    Page<BriefRecordProjection> findRecordsByUserId(@Param("userId") String userId, Pageable pageable);

    @Modifying
    @Query(value = "INSERT INTO records (user_id, course_id, crew_id, name, start_time, average_pace, average_heart_rate, distance, cadence, elapsed_time, altitude_change, running_shoes, calories, memo, gps_data) " +
            "VALUES (:userId, :courseId, :crewId, :name, :startTime, :averagePace, :averageHeartRate, :distance, :cadence, :elapsedTime, :altitudeChange, :runningShoes, :calories, :memo, ST_GeomFromText(:gpsData, 4326))",
            nativeQuery = true)
    Integer insertRecord(
            @Param("userId") String userId,
            @Param("courseId") Long courseId, // 없으면 null
            @Param("crewId") Long crewId,     // 없으면 null
            @Param("name") String name,
            @Param("startTime") LocalDateTime startTime,
            @Param("averagePace") Integer averagePace, //초 단위 저장
            @Param("averageHeartRate") Integer averageHeartRate,
            @Param("distance") Double distance,
            @Param("cadence") Integer cadence,
            @Param("elapsedTime") Integer elapsedTime,
            @Param("altitudeChange") Double altitudeChange,
            @Param("runningShoes") String runningShoes,
            @Param("calories") Integer calories,
            @Param("memo") String memo,
            @Param("gpsData") String gpsData // GPS는 문자열(WKT)로 받아서 DB 함수로 변환!
    );

    //기록 삭제
    @Modifying
    @Query(value="DELETE FROM records WHERE record_id = :id",
            nativeQuery = true)
    Integer deleteRecord(
            @Param("id") Long id
    );

    //기록 상세 조회
    @Query(value="SELECT * FROM records WHERE record_id= :id",
            nativeQuery = true)
    Optional<Record> findRecordDetail(
        @Param("id") Long id
    );
}

