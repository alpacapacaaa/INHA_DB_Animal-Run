package com.shaperun.domain.room.repository;

import com.shaperun.domain.room.entity.RoomMember;
import com.shaperun.domain.room.enums.RoomRole;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RoomMemberRepository extends JpaRepository<RoomMember, Long> {

    List<RoomMember> findByRoomId(Long roomId);

    List<RoomMember> findByUserId(Long userId);

    Optional<RoomMember> findByRoomIdAndUserId(Long roomId, Long userId);

    boolean existsByRoomIdAndUserId(Long roomId, Long userId);

    long countByRoomId(Long roomId);

    void deleteByRoomIdAndUserId(Long roomId, Long userId);

    Optional<RoomMember> findByRoomIdAndRole(Long roomId, RoomRole role);
}
