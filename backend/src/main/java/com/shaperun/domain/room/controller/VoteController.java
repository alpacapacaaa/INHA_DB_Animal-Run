package com.shaperun.domain.room.controller;

import com.shaperun.domain.room.dto.VoteDto;
import com.shaperun.domain.room.service.VoteService;
import com.shaperun.global.response.ApiResponse;
import jakarta.validation.Valid;
import java.util.List;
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
@RequestMapping("/api/rooms/{roomId}/votes")
@RequiredArgsConstructor
public class VoteController {

    private final VoteService voteService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<VoteDto.Response>>> getVotes(@PathVariable Long roomId) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return ResponseEntity.ok(ApiResponse.success("투표 목록 조회가 완료되었습니다.",
                voteService.getVotes(email, roomId)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<VoteDto.Response>> createVote(
            @PathVariable Long roomId,
            @RequestBody @Valid VoteDto.CreateRequest req) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return ResponseEntity.ok(ApiResponse.success("투표가 생성되었습니다.",
                voteService.createVote(email, roomId, req)));
    }

    @PostMapping("/{voteId}/cast")
    public ResponseEntity<ApiResponse<VoteDto.Response>> castVote(
            @PathVariable Long roomId,
            @PathVariable Long voteId,
            @RequestBody @Valid VoteDto.CastRequest req) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return ResponseEntity.ok(ApiResponse.success("투표가 완료되었습니다.",
                voteService.castVote(email, roomId, voteId, req)));
    }

    @PatchMapping("/{voteId}/close")
    public ResponseEntity<ApiResponse<Void>> closeVote(
            @PathVariable Long roomId,
            @PathVariable Long voteId) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        voteService.closeVote(email, roomId, voteId);
        return ResponseEntity.ok(ApiResponse.success("투표가 종료되었습니다."));
    }

    @DeleteMapping("/{voteId}")
    public ResponseEntity<ApiResponse<Void>> deleteVote(
            @PathVariable Long roomId,
            @PathVariable Long voteId) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        voteService.deleteVote(email, roomId, voteId);
        return ResponseEntity.ok(ApiResponse.success("투표가 삭제되었습니다."));
    }
}
