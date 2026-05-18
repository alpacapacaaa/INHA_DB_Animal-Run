package com.shaperun.domain.shoe.repository;

import com.shaperun.domain.shoe.entity.RunningShoe;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RunningShoeRepository extends JpaRepository<RunningShoe, Long> {

    List<RunningShoe> findByUserId(Long userId);
}
