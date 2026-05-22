package com.shaperun.domain.room.repository;

import com.shaperun.domain.room.entity.RoomNotice;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RoomNoticeRepository extends JpaRepository<RoomNotice, Long> {

    List<RoomNotice> findByRoomIdOrderByCreatedAtAsc(Long roomId);
}
