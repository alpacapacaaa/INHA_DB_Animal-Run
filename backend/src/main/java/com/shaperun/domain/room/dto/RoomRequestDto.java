package com.shaperun.domain.room.dto;

import com.shaperun.domain.room.enums.JoinType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.NoArgsConstructor;

public class RoomRequestDto {

    @Getter
    @NoArgsConstructor
    public static class CreateRoomRequest {

        @NotBlank
        private String title;

        private Long courseId;

        @NotNull
        @Min(180)
        @Max(720)
        private Integer pace;

        @NotBlank
        private String scheduleDays;

        @NotNull
        @Min(2)
        @Max(20)
        private Integer maxParticipants;

        @NotNull
        private JoinType joinType;

        private String password;
    }

    @Getter
    @NoArgsConstructor
    public static class JoinRoomRequest {

        private String password;
    }

    @Getter
    @NoArgsConstructor
    public static class HandleJoinRequest {

        @NotNull
        private Boolean accept;
    }

    @Getter
    @NoArgsConstructor
    public static class JoinByInviteRequest {

        @NotBlank
        private String inviteCode;
    }
}
