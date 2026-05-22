package com.shaperun.domain.room.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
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

        @JsonProperty("id")
        private Long roomId;
        private String inviteCode;
        private String title;
        private Integer pace;
        private String scheduleDays;
        private Integer maxParticipants;
        private Integer currentParticipants;
        private JoinType joinType;
        private RoomRole myRole;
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

        @JsonProperty("id")
        private Long userId;
        @JsonProperty("name")
        private String userName;
        private RoomRole role;
    }

    @Getter
    @Builder
    public static class JoinRequestInfo {

        @JsonProperty("id")
        private Long requestId;
        @JsonProperty("userId")
        private Long userId;
        private String userName;
        private LocalDate requestedAt;
    }

    @Getter
    @Builder
    public static class RoomDetailResponse {

        @JsonProperty("id")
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
