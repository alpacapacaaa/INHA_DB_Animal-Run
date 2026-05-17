package com.shaperun.domain.shoe.controller;

import com.shaperun.domain.shoe.dto.ShoeRequestDto;
import com.shaperun.domain.shoe.dto.ShoeResponseDto;
import com.shaperun.domain.shoe.service.ShoeService;
import com.shaperun.global.response.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/shoes")
@RequiredArgsConstructor
public class ShoeController {

    private final ShoeService shoeService;

    @GetMapping
    public ResponseEntity<ApiResponse<ShoeResponseDto.ShoeListResponse>> getShoes() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return ResponseEntity.ok(
                ApiResponse.success("러닝화 목록 조회가 완료되었습니다.", shoeService.getShoes(email)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<Void>> addShoe(
            @RequestBody @Valid ShoeRequestDto.AddShoeRequest req) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        shoeService.addShoe(email, req);
        return ResponseEntity.ok(ApiResponse.success("러닝화가 추가되었습니다."));
    }

    @PatchMapping("/{shoeId}/distance")
    public ResponseEntity<ApiResponse<Void>> addDistance(
            @PathVariable Long shoeId,
            @RequestBody @Valid ShoeRequestDto.AddDistanceRequest req) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        shoeService.addDistance(email, shoeId, req);
        return ResponseEntity.ok(ApiResponse.success("거리가 업데이트되었습니다."));
    }

    @DeleteMapping("/{shoeId}")
    public ResponseEntity<ApiResponse<Void>> deleteShoe(@PathVariable Long shoeId) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        shoeService.deleteShoe(email, shoeId);
        return ResponseEntity.ok(ApiResponse.success("러닝화가 삭제되었습니다."));
    }
}
