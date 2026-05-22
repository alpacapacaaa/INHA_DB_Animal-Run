package com.shaperun.domain.room.repository;

import com.shaperun.domain.room.entity.RoomVote;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RoomVoteRepository extends JpaRepository<RoomVote, Long> {

    List<RoomVote> findByRoomIdOrderByCreatedAtDesc(Long roomId);
}
