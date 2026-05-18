package com.shaperun.domain.record.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import org.locationtech.jts.geom.LineString;
import java.time.LocalDateTime;

@Builder
@Entity
@Table(name = "records")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
public class Record {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "record_id")
    private Long id;

    // --- 외래키 (나중에 객체로 변경될 예정) ---
    @Column(name = "user_id", nullable = false)
    private String userId;

    @Column(name = "course_id")
    private Long courseId;

    @Column(name = "crew_id")
    private Long crewId;

    // --- 러닝 기록 핵심 데이터 ---
    @Column(length=255)
    private String name;

    @Column(nullable = false)
    private LocalDateTime startTime;

    @Column(nullable = false)
    private Integer averagePace; // 초 단위 저장 (예: 330)

    private Integer averageHeartRate;

    @Column(nullable = false)
    private Double distance;

    private Integer cadence;

    @Column(nullable = false)
    private Integer elapsedTime; // 초 단위

    private Double altitudeChange;

    @Column(length = 50)
    private String runningShoes;

    @Column(nullable = false)
    private Integer calories;

    @Column(length = 1000)
    private String memo;

    @Column(columnDefinition = "geometry(LineString, 4326)", nullable = false)
    private LineString gpsData;

}
