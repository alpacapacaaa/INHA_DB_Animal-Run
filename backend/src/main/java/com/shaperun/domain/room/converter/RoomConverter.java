package com.shaperun.domain.room.converter;

import com.shaperun.domain.room.dto.RoomRequestDto;
import com.shaperun.domain.room.dto.RoomResponseDto;
import com.shaperun.domain.room.entity.JoinRequest;
import com.shaperun.domain.room.entity.Room;
import com.shaperun.domain.room.entity.RoomMember;
import com.shaperun.domain.room.enums.JoinType;
import com.shaperun.domain.room.enums.RoomRole;
import java.util.List;

public class RoomConverter {

    public static Room toRoom(RoomRequestDto.CreateRoomRequest req, String inviteCode, String encodedPassword) {
        return Room.builder()
                .inviteCode(inviteCode)
                .title(req.getTitle())
                .courseId(req.getCourseId())
                .pace(req.getPace())
                .scheduleDays(req.getScheduleDays())
                .maxParticipants(req.getMaxParticipants())
                .joinType(req.getJoinType())
                .password(req.getJoinType() == JoinType.PASSWORD ? encodedPassword : null)
                .build();
    }

    public static RoomMember toRoomMember(Long userId, Long roomId, RoomRole role) {
        return RoomMember.builder()
                .userId(userId)
                .roomId(roomId)
                .role(role)
                .build();
    }

    public static RoomResponseDto.CreateRoomResponse toCreateRoomResponse(Room room) {
        return RoomResponseDto.CreateRoomResponse.builder()
                .roomId(room.getRoomId())
                .inviteCode(room.getInviteCode())
                .build();
    }

    public static RoomResponseDto.RoomListItem toRoomListItem(Room room, int currentParticipants, RoomRole myRole) {
        return RoomResponseDto.RoomListItem.builder()
                .roomId(room.getRoomId())
                .inviteCode(room.getInviteCode())
                .title(room.getTitle())
                .pace(room.getPace())
                .scheduleDays(room.getScheduleDays())
                .maxParticipants(room.getMaxParticipants())
                .currentParticipants(currentParticipants)
                .joinType(room.getJoinType())
                .myRole(myRole)
                .build();
    }

    public static RoomResponseDto.RoomMemberInfo toRoomMemberInfo(RoomMember member, String userName) {
        return RoomResponseDto.RoomMemberInfo.builder()
                .userId(member.getUserId())
                .userName(userName)
                .role(member.getRole())
                .build();
    }

    public static RoomResponseDto.JoinRequestInfo toJoinRequestInfo(JoinRequest request, String userName) {
        return RoomResponseDto.JoinRequestInfo.builder()
                .requestId(request.getRequestId())
                .userId(request.getUserId())
                .userName(userName)
                .requestedAt(request.getRequestedAt())
                .build();
    }

    public static RoomResponseDto.RoomDetailResponse toRoomDetailResponse(
            Room room,
            List<RoomResponseDto.RoomMemberInfo> members,
            List<RoomResponseDto.JoinRequestInfo> pendingRequests) {
        return RoomResponseDto.RoomDetailResponse.builder()
                .roomId(room.getRoomId())
                .inviteCode(room.getInviteCode())
                .title(room.getTitle())
                .courseId(room.getCourseId())
                .pace(room.getPace())
                .scheduleDays(room.getScheduleDays())
                .maxParticipants(room.getMaxParticipants())
                .joinType(room.getJoinType())
                .createdAt(room.getCreatedAt())
                .members(members)
                .pendingRequests(pendingRequests)
                .build();
    }
}
