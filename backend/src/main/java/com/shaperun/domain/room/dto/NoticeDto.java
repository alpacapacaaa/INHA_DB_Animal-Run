package com.shaperun.domain.room.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

public class NoticeDto {

    @Getter
    @NoArgsConstructor
    public static class CreateRequest {

        @NotBlank
        private String text;
    }

    @Getter
    @Builder
    public static class Response {

        private Long id;
        private Long senderId;
        private String senderName;
        private String text;
        private String sentAt;
    }
}
