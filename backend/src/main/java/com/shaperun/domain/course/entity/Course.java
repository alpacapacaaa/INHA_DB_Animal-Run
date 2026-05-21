package com.shaperun.domain.course.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.locationtech.jts.geom.Point;

@Builder
@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@Table(name = "courses")
public class Course {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "course_id")
    private Long id;

    @Column(name = "user_id")
    private Long userId; // 코스 등록자

    @Column(name = "record_id")
    private Long recordId;

    @Column(nullable = false)
    private String name;

    @Column(length = 1000)
    private String description;

    @Column(name = "grade_by_official")
    @Builder.Default
    private Double gradeByOfficial = 0.0;

    @Column(name = "grade_by_user")
    @Builder.Default
    private Double gradeByUser = 0.0;

    @Column(nullable = false, length = 100)
    private String shape;

    @Column(nullable = false)
    private String region;

    @Column(nullable = false)
    private Double distance;

    @Column(nullable = false, columnDefinition = "integer default 0")
    @Builder.Default
    private Integer likes = 0;

    @Column(name = "run_count", nullable = false, columnDefinition = "integer default 0")
    @Builder.Default
    private Integer runCount = 0;

    @Column(name = "gps_data", nullable = false, columnDefinition = "TEXT")
    private String gpsData;

    @Column(name = "start_point", nullable = false, columnDefinition = "geometry(Point, 4326)")
    private Point startPoint;

    //추가
    private String caution;

    @Column(name = "is_official", nullable = false)
    private Boolean isOfficial;

    public void increaseLikes() {
        this.likes++;
    }

    public void decreaseLikes() {
        if (this.likes > 0) {
            this.likes--;
        }
    }

    public void updateGradeByUser(Double gradeByUser) {
        this.gradeByUser = gradeByUser;
    }
}
