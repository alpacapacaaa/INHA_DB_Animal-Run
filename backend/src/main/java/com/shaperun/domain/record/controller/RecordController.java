package com.shaperun.domain.record.controller;

import com.shaperun.domain.record.dto.BriefRecordRequest;
import com.shaperun.domain.record.dto.BriefRecordResponse;
import com.shaperun.domain.record.dto.PeriodType;
import com.shaperun.domain.record.dto.ProfileSummaryResponse;
import com.shaperun.domain.record.dto.RecordDetailResponse;
import com.shaperun.domain.record.dto.RecordRequest;
import com.shaperun.domain.record.service.RecordService;
import jakarta.validation.Valid;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/records") // 이 컨트롤러의 기본 주소는 '/api/records'로 시작함
@RequiredArgsConstructor
public class RecordController {

    private final RecordService recordService;

    // 1. 러닝 기록 저장 API
    @PostMapping
    public ResponseEntity<Map<String, Long>> insertRecord(@Valid @RequestBody RecordRequest request) {
        Long recordId = recordService.insertRecord(request);
        return ResponseEntity.ok(Map.of("recordId", recordId));
    }

    // 2. 러닝 기록 조회 API
    @GetMapping
    public ResponseEntity<Page<BriefRecordResponse>> getUserRecords(
            @Valid BriefRecordRequest briefRecordRequest
    ) {
        Page<BriefRecordResponse> records = recordService.getUserRecords(briefRecordRequest);

        // 프론트엔드에게 상자들을 던져줌
        return ResponseEntity.ok(records);
    }

    /**
     * 3. 특정 러닝 기록 상세 조회 (Read - Detail)
     * GET /api/records/{id} (예: GET /api/records/5)
     */
    @GetMapping("/{id}")
    public ResponseEntity<RecordDetailResponse> getRecordDetail(@PathVariable Long id) {
        RecordDetailResponse recordDetail = recordService.getRecordDetail(id);
        return ResponseEntity.ok(recordDetail);
    }

    /**
     * 4. 러닝 기록 삭제 (Delete)
     * DELETE /api/records/{id} (예: DELETE /api/records/5)
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteRecord(@PathVariable Long id) {
        recordService.deleteRecord(id);
        // 성공적으로 삭제되어 돌려줄 콘텐츠가 없다는 뜻의 204 No Content를 반환합니다.
        return ResponseEntity.noContent().build();
    }

    //자신의 지금까지의 러닝 거리 및 러닝 횟수 반환
    @GetMapping("/summary")
    public ResponseEntity<ProfileSummaryResponse> getProfileSummary(
        @RequestParam(defaultValue = "ALL") PeriodType period
    ) {
        ProfileSummaryResponse response =
            recordService.getProfileSummary(period);

        return ResponseEntity.ok(response);
    }
}
