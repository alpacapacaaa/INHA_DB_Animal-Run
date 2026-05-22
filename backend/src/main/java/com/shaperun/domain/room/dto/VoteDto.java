package com.shaperun.domain.room.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

public class VoteDto {

    @Getter
    @NoArgsConstructor
    public static class CreateRequest {

        @NotBlank
        private String question;

        @NotNull
        @Size(min = 2, max = 4)
        private List<String> options;
    }

    @Getter
    @NoArgsConstructor
    public static class CastRequest {

        @NotNull
        private Long optionId;
    }

    @Getter
    @Builder
    public static class OptionResponse {

        private Long id;
        private String label;
        private int count;
    }

    @Getter
    @Builder
    public static class Response {

        private Long id;
        private String question;
        private List<OptionResponse> options;
        private Long myVoteId;
        private boolean closed;
    }
}
