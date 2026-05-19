package com.shaperun.domain.room.entity;

import com.shaperun.domain.room.enums.JoinType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.LocalDate;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Getter
@NoArgsConstructor
@Table(name = "room")
public class Room {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "room_id")
    private Long roomId;

    @Column(name = "invite_code", length = 6, nullable = false, unique = true)
    private String inviteCode;

    @Column(name = "title", length = 50, nullable = false)
    private String title;

    @Column(name = "course_id")
    private Long courseId;

    @Column(name = "pace", nullable = false)
    private Integer pace;

    @Column(name = "schedule_days", length = 50, nullable = false)
    private String scheduleDays;

    @Column(name = "max_participants", nullable = false)
    private Integer maxParticipants;

    @Enumerated(EnumType.STRING)
    @Column(name = "join_type", nullable = false)
    private JoinType joinType;

    @Column(name = "password")
    private String password;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDate createdAt;

    @PrePersist
    private void prePersist() {
        this.createdAt = LocalDate.now();
    }

    @Builder
    public Room(String inviteCode, String title, Long courseId, Integer pace,
            String scheduleDays, Integer maxParticipants, JoinType joinType, String password) {
        this.inviteCode = inviteCode;
        this.title = title;
        this.courseId = courseId;
        this.pace = pace;
        this.scheduleDays = scheduleDays;
        this.maxParticipants = maxParticipants;
        this.joinType = joinType;
        this.password = password;
    }
}
