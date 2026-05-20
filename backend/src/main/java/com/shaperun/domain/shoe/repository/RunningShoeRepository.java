package com.shaperun.domain.shoe.repository;

import com.shaperun.domain.shoe.entity.RunningShoe;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RunningShoeRepository extends JpaRepository<RunningShoe, Long> {

    List<RunningShoe> findByUserId(Long userId);

    // [COALESCE]
    // SUM 결과가 null이면 → 0 반환
    // SUM 결과가 있으면 → 그 값 반환
    @Query("SELECT COALESCE(SUM(s.totalDistance), 0) FROM RunningShoe s WHERE s.userId = :userId")
    double sumTotalDistanceByUserId(@Param("userId") Long userId);
}
