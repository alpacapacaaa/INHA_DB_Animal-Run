package com.shaperun.domain.record.service;

import com.shaperun.domain.record.dto.BriefRecordProjection;
import com.shaperun.domain.record.dto.BriefRecordRequest;
import com.shaperun.domain.record.dto.BriefRecordResponse;
import com.shaperun.domain.record.dto.PeriodType;
import com.shaperun.domain.record.dto.RecordDetailResponse;
import com.shaperun.domain.record.dto.RecordRequest;
import com.shaperun.domain.record.entity.Record;
import com.shaperun.domain.record.repository.RecordRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class RecordService {

    private final RecordRepository recordRepository;

    //러닝 기록 저장
    @Transactional
    public void insertRecord(RecordRequest request) {
        recordRepository.insertRecord(
                request.userId(),
                request.courseId(),
                request.crewId(),
                request.name(),
                request.startTime(),
                request.averagePace(),
                request.averageHeartRate(),
                request.distance(),
                request.cadence(),
                request.elapsedTime(),
                request.altitudeChange(),
                request.runningShoes(),
                request.calories(),
                request.gpsData(),
                request.memo()
        );
    }

    //periodType에 맞게 기록들 리턴
    @Transactional(readOnly = true)
    public Page<BriefRecordResponse> getUserRecords(BriefRecordRequest request) {
        Pageable pageable = PageRequest.of(request.page(), request.size());

        if (request.period() == PeriodType.ALL) {
            Page<BriefRecordProjection> recordPage = recordRepository.findRecordsByUserId(request.userId(), pageable);
            return recordPage.map(BriefRecordResponse::new);
        }

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime startDate;

        switch (request.period()) {
            case DAILY -> startDate = now.with(java.time.LocalTime.MIN); // 오늘 00:00:00
            case WEEKLY -> startDate = now.with(java.time.DayOfWeek.MONDAY)
                .with(java.time.LocalTime.MIN); // 이번주 월욜 00:00:00
            case MONTHLY -> startDate = now.withDayOfMonth(1).with(java.time.LocalTime.MIN); // 이번달 1일 00:00:00
            case YEARLY -> startDate = now.withDayOfYear(1).with(java.time.LocalTime.MIN); // 올해 1월 1일 00:00:00
            default -> throw new IllegalArgumentException("잘못된 기간 타입입니다");
        }

        Page<BriefRecordProjection> recordPage = recordRepository
            .findRecordsByDate(request.userId(), startDate, now, pageable);

        return recordPage.map(BriefRecordResponse::new);
    }

    //상세 기록 리턴
    @Transactional(readOnly = true)
    public RecordDetailResponse getRecordDetail(Long id) {
        Record record = recordRepository.findRecordDetail(id)
                .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 러닝 기록입니다. ID: " + id));

        return new RecordDetailResponse(record);
    }

    //기록 삭제
    @Transactional
    public void deleteRecord(Long id) {
        if (recordRepository.deleteRecord(id) == 0) {
            throw new IllegalArgumentException("삭제하려는 기록이 존재하지 않습니다. ID: " + id);
        }

        recordRepository.deleteById(id);
    }
}
