package com.shaperun.domain.course.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Builder
@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@Table(
        name = "course_likes", // DDL과 매핑 일치
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "unique_user_course_like",
                        columnNames = {"user_id", "course_id"} // 🌟 좋아요 중복 방지
                )
        }
)
public class CourseLike {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "course_id", nullable = false)
    private Long courseId;

    @Column(name = "user_id", nullable = false)
    private String userId;

    @Column(nullable = false)
    private LocalDateTime likedDate;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "course_id", nullable = false)
    private Course course;

    @PrePersist
    protected void onCreate() {
        this.likedDate = LocalDateTime.now();
    }
}
