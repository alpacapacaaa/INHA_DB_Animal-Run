package com.shaperun.domain.shoe.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Getter
@NoArgsConstructor
@Table(name = "running_shoe")
public class RunningShoe {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "shoe_id")
    private Long shoeId;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "shoe_name", length = 50, nullable = false)
    private String shoeName;

    @Column(name = "brand", length = 50, nullable = false)
    private String brand;

    @Column(name = "total_distance", nullable = false)
    private double totalDistance;

    @Column(name = "goal_distance", nullable = false)
    private double goalDistance;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    private void prePersist() {
        this.createdAt = LocalDateTime.now();
        this.totalDistance = 0.0;
    }

    @Builder
    public RunningShoe(Long userId, String shoeName, String brand, double goalDistance) {
        this.userId = userId;
        this.shoeName = shoeName;
        this.brand = brand;
        this.goalDistance = goalDistance;
    }

    public void addDistance(double distance) {
        this.totalDistance += distance;
    }
}
