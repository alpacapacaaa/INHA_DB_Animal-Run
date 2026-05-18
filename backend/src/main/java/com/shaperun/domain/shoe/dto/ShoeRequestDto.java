package com.shaperun.domain.shoe.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;

public class ShoeRequestDto {

    @Getter
    @NoArgsConstructor
    public static class AddShoeRequest {

        @NotBlank
        @Size(max = 50)
        private String shoeName;

        @NotBlank
        @Size(max = 50)
        private String brand;

        @NotNull
        @Positive
        private Double goalDistance;
    }

    @Getter
    @NoArgsConstructor
    public static class AddDistanceRequest {

        @NotNull
        @Positive
        private Double distance;
    }
}
