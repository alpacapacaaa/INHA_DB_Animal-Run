package com.shaperun.domain.room.dto;

import com.shaperun.domain.room.enums.JoinType;
import com.shaperun.domain.room.enums.RoomRole;
import java.time.LocalDate;
import java.util.List;
import lombok.Builder;
import lombok.Getter;

public class RoomResponseDto {

    @Getter
    @Builder
    public static class RoomListItem {

        private Long roomId;
        private String inviteCode;
        private String title;
        private Integer pace;
        private String scheduleDays;
        private Integer maxParticipants;
        private Integer currentParticipants;
        private JoinType joinType;
    }

    @Getter
    @Builder
    public static class RoomListResponse {

        private int pageNumber;
        private int totalPages;
        private long totalRooms;
        private List<RoomListItem> content;
    }

    @Getter
    @Builder
    public static class RoomMemberInfo {

        private Long userId;
        private String userName;
        private RoomRole role;
    }

    @Getter
    @Builder
    public static class JoinRequestInfo {

        private Long requestId;
        private Long userId;
        private String userName;
        private LocalDate requestedAt;
    }

    @Getter
    @Builder
    public static class RoomDetailResponse {

        private Long roomId;
        private String inviteCode;
        private String title;
        private Long courseId;
        private Integer pace;
        private String scheduleDays;
        private Integer maxParticipants;
        private JoinType joinType;
        private LocalDate createdAt;
        private List<RoomMemberInfo> members;
        private List<JoinRequestInfo> pendingRequests;
    }

    @Getter
    @Builder
    public static class CreateRoomResponse {

        private Long roomId;
        private String inviteCode;
    }
}
