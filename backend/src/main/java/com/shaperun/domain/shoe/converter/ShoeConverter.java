package com.shaperun.domain.shoe.converter;

import com.shaperun.domain.shoe.dto.ShoeRequestDto;
import com.shaperun.domain.shoe.dto.ShoeResponseDto;
import com.shaperun.domain.shoe.entity.RunningShoe;

public class ShoeConverter {

    public static RunningShoe toRunningShoe(Long userId, ShoeRequestDto.AddShoeRequest req) {
        return RunningShoe.builder()
                .userId(userId)
                .shoeName(req.getShoeName())
                .brand(req.getBrand())
                .goalDistance(req.getGoalDistance())
                .build();
    }

    public static ShoeResponseDto.ShoeItem toShoeItem(RunningShoe shoe) {
        return ShoeResponseDto.ShoeItem.builder()
                .shoeId(shoe.getShoeId())
                .shoeName(shoe.getShoeName())
                .brand(shoe.getBrand())
                .totalDistance(shoe.getTotalDistance())
                .goalDistance(shoe.getGoalDistance())
                .build();
    }
}
