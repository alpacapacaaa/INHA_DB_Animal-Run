package com.shaperun.domain.shoe.service;

import com.shaperun.domain.shoe.converter.ShoeConverter;
import com.shaperun.domain.shoe.dto.ShoeRequestDto;
import com.shaperun.domain.shoe.dto.ShoeResponseDto;
import com.shaperun.domain.shoe.entity.RunningShoe;
import com.shaperun.domain.shoe.repository.RunningShoeRepository;
import com.shaperun.domain.user.entity.User;
import com.shaperun.domain.user.repository.UserRepository;
import com.shaperun.global.exception.CustomException;
import com.shaperun.global.exception.ErrorCode;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ShoeService {

    private final RunningShoeRepository shoeRepository;
    private final UserRepository userRepository;

    public ShoeResponseDto.ShoeListResponse getShoes(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new CustomException(ErrorCode.USER_NOT_FOUND));
        List<ShoeResponseDto.ShoeItem> shoes = shoeRepository.findByUserId(user.getUserId())
                .stream()
                .map(ShoeConverter::toShoeItem)
                .toList();
        return ShoeResponseDto.ShoeListResponse.builder().shoes(shoes).build();
    }

    @Transactional
    public void addShoe(String email, ShoeRequestDto.AddShoeRequest req) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new CustomException(ErrorCode.USER_NOT_FOUND));
        shoeRepository.save(ShoeConverter.toRunningShoe(user.getUserId(), req));
    }

    @Transactional
    public void addDistance(String email, Long shoeId, ShoeRequestDto.AddDistanceRequest req) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new CustomException(ErrorCode.USER_NOT_FOUND));
        RunningShoe shoe = shoeRepository.findById(shoeId)
                .orElseThrow(() -> new CustomException(ErrorCode.SHOE_NOT_FOUND));
        if (!shoe.getUserId().equals(user.getUserId())) {
            throw new CustomException(ErrorCode.FORBIDDEN);
        }
        shoe.addDistance(req.getDistance());
    }

    @Transactional
    public void deleteShoe(String email, Long shoeId) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new CustomException(ErrorCode.USER_NOT_FOUND));
        RunningShoe shoe = shoeRepository.findById(shoeId)
                .orElseThrow(() -> new CustomException(ErrorCode.SHOE_NOT_FOUND));
        if (!shoe.getUserId().equals(user.getUserId())) {
            throw new CustomException(ErrorCode.FORBIDDEN);
        }
        shoeRepository.delete(shoe);
    }
}
