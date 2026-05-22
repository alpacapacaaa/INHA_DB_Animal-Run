package com.shaperun.domain.room.controller;

import com.shaperun.domain.room.dto.RoomRequestDto;
import com.shaperun.domain.room.dto.RoomResponseDto;
import com.shaperun.domain.room.service.RoomService;
import com.shaperun.global.response.ApiResponse;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/rooms")
@RequiredArgsConstructor
public class RoomController {

    private final RoomService roomService;

    @GetMapping("/my")
    public ResponseEntity<ApiResponse<List<RoomResponseDto.RoomListItem>>> getMyRooms() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return ResponseEntity.ok(ApiResponse.success("내 방 목록 조회가 완료되었습니다.", roomService.getMyRooms(email)));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<RoomResponseDto.RoomListResponse>> getRooms(Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.success("방 목록 조회가 완료되었습니다.", roomService.getRooms(pageable)));
    }

    @GetMapping("/{roomId}")
    public ResponseEntity<ApiResponse<RoomResponseDto.RoomDetailResponse>> getRoomDetail(
            @PathVariable Long roomId) {
        return ResponseEntity.ok(ApiResponse.success("방 상세 조회가 완료되었습니다.", roomService.getRoomDetail(roomId)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<RoomResponseDto.CreateRoomResponse>> createRoom(
            @RequestBody @Valid RoomRequestDto.CreateRoomRequest req) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return ResponseEntity.ok(ApiResponse.success("방이 생성되었습니다.", roomService.createRoom(email, req)));
    }

    @PostMapping("/invite")
    public ResponseEntity<ApiResponse<Void>> joinByInviteCode(
            @RequestBody @Valid RoomRequestDto.JoinByInviteRequest req) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        roomService.joinByInviteCode(email, req);
        return ResponseEntity.ok(ApiResponse.success("방에 참여했습니다."));
    }

    @PostMapping("/{roomId}/join")
    public ResponseEntity<ApiResponse<Void>> joinRoom(
            @PathVariable Long roomId,
            @RequestBody RoomRequestDto.JoinRoomRequest req) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        roomService.joinRoom(email, roomId, req);
        return ResponseEntity.ok(ApiResponse.success("방에 참여했습니다."));
    }

    @PostMapping("/{roomId}/request")
    public ResponseEntity<ApiResponse<Void>> requestJoin(@PathVariable Long roomId) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        roomService.requestJoin(email, roomId);
        return ResponseEntity.ok(ApiResponse.success("참가 신청이 완료되었습니다."));
    }

    @PostMapping("/{roomId}/requests/{requestId}")
    public ResponseEntity<ApiResponse<Void>> handleJoinRequest(
            @PathVariable Long roomId,
            @PathVariable Long requestId,
            @RequestBody @Valid RoomRequestDto.HandleJoinRequest req) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        roomService.handleJoinRequest(email, roomId, requestId, req);
        return ResponseEntity.ok(ApiResponse.success("처리가 완료되었습니다."));
    }

    @DeleteMapping("/{roomId}")
    public ResponseEntity<ApiResponse<Void>> deleteRoom(@PathVariable Long roomId) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        roomService.deleteRoom(email, roomId);
        return ResponseEntity.ok(ApiResponse.success("방이 삭제되었습니다."));
    }

    @DeleteMapping("/{roomId}/leave")
    public ResponseEntity<ApiResponse<Void>> leaveRoom(@PathVariable Long roomId) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        roomService.leaveRoom(email, roomId);
        return ResponseEntity.ok(ApiResponse.success("방에서 나갔습니다."));
    }

    @PatchMapping("/{roomId}/host/{newHostId}")
    public ResponseEntity<ApiResponse<Void>> delegateHost(
            @PathVariable Long roomId,
            @PathVariable Long newHostId) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        roomService.delegateHost(email, roomId, newHostId);
        return ResponseEntity.ok(ApiResponse.success("방장이 위임되었습니다."));
    }

    @DeleteMapping("/{roomId}/members/{targetUserId}")
    public ResponseEntity<ApiResponse<Void>> kickMember(
            @PathVariable Long roomId,
            @PathVariable Long targetUserId) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        roomService.kickMember(email, roomId, targetUserId);
        return ResponseEntity.ok(ApiResponse.success("멤버를 추방했습니다."));
    }
}
