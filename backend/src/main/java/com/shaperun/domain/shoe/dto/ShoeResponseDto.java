package com.shaperun.domain.shoe.dto;

import java.util.List;
import lombok.Builder;
import lombok.Getter;

public class ShoeResponseDto {

    @Getter
    @Builder
    public static class ShoeListResponse {

        private List<ShoeItem> shoes;
    }

    @Getter
    @Builder
    public static class ShoeItem {

        private Long shoeId;
        private String shoeName;
        private String brand;
        private double totalDistance;
        private double goalDistance;
    }
}
