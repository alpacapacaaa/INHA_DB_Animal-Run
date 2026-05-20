package com.shaperun.domain.room.entity;

import com.shaperun.domain.room.enums.RoomRole;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.LocalDate;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Getter
@NoArgsConstructor
@Table(name = "room_member",
        uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "room_id"}))
public class RoomMember {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "room_id", nullable = false)
    private Long roomId;

    @Enumerated(EnumType.STRING)
    @Column(name = "role", nullable = false)
    private RoomRole role;

    @Column(name = "joined_date", nullable = false, updatable = false)
    private LocalDate joinedDate;

    @PrePersist
    private void prePersist() {
        this.joinedDate = LocalDate.now();
    }

    @Builder
    public RoomMember(Long userId, Long roomId, RoomRole role) {
        this.userId = userId;
        this.roomId = roomId;
        this.role = role;
    }

    public void updateRole(RoomRole role) {
        this.role = role;
    }
}
