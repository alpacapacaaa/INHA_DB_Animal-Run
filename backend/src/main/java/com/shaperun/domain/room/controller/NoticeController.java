package com.shaperun.domain.room.controller;

import com.shaperun.domain.room.dto.NoticeDto;
import com.shaperun.domain.room.service.NoticeService;
import com.shaperun.global.response.ApiResponse;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/rooms/{roomId}/notices")
@RequiredArgsConstructor
public class NoticeController {

    private final NoticeService noticeService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<NoticeDto.Response>>> getNotices(@PathVariable Long roomId) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return ResponseEntity.ok(ApiResponse.success("공지 목록 조회가 완료되었습니다.",
                noticeService.getNotices(email, roomId)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<NoticeDto.Response>> createNotice(
            @PathVariable Long roomId,
            @RequestBody @Valid NoticeDto.CreateRequest req) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return ResponseEntity.ok(ApiResponse.success("공지가 등록되었습니다.",
                noticeService.createNotice(email, roomId, req)));
    }

    @DeleteMapping("/{noticeId}")
    public ResponseEntity<ApiResponse<Void>> deleteNotice(
            @PathVariable Long roomId,
            @PathVariable Long noticeId) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        noticeService.deleteNotice(email, roomId, noticeId);
        return ResponseEntity.ok(ApiResponse.success("공지가 삭제되었습니다."));
    }
}
