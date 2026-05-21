package com.shaperun.domain.user.dto;

import com.shaperun.domain.record.dto.BriefRecordResponse;
import com.shaperun.domain.shoe.dto.ShoeResponseDto;
import com.shaperun.domain.user.enums.RunLevel;
import java.util.List;
import lombok.Builder;
import lombok.Getter;

public class UserResponseDto {

    @Getter
    @Builder
    public static class SigninResponse {

        private Long userId;
        private String token;
    }

    @Getter
    @Builder
    public static class ProfileResponse {

        private String userName;
        private String email;
        private RunLevel level;
        private boolean levelTested;
        private double totalDistance;
        private double averagePace;
        private List<BriefRecordResponse> records;
        private List<ShoeResponseDto.ShoeItem> shoes;
    }
}
