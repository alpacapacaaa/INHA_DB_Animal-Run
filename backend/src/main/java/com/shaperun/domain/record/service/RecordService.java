package com.shaperun.domain.record.service;

import com.shaperun.domain.record.dto.BriefRecordProjection;
import com.shaperun.domain.record.dto.BriefRecordRequest;
import com.shaperun.domain.record.dto.BriefRecordResponse;
import com.shaperun.domain.record.dto.PeriodType;
import com.shaperun.domain.record.dto.ProfileSummaryProjection;
import com.shaperun.domain.record.dto.ProfileSummaryResponse;
import com.shaperun.domain.record.dto.RecordDetailResponse;
import com.shaperun.domain.record.dto.RecordRequest;
import com.shaperun.domain.record.entity.Record;
import com.shaperun.domain.record.repository.RecordRepository;
import com.shaperun.global.common.BriefGpsResponse;
import com.shaperun.global.common.GpsConverter;
import com.shaperun.global.common.GpsRequest;
import lombok.RequiredArgsConstructor;
import org.locationtech.jts.geom.LineString;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
public class RecordService {

    private final GpsConverter gpsConverter;
    private final RecordRepository recordRepository;
    private final com.shaperun.global.common.RegionFinderByPoint regionFinderByPoint;
    private final com.shaperun.global.jwt.UserProvider userProvider;
    private final com.shaperun.domain.course.repository.CourseRepository courseRepository;

    //러닝 기록 저장
    @Transactional
    public Long insertRecord(RecordRequest request) {
        Long userId = userProvider.getUserId();
        LineString gpsData = gpsConverter.convertToLineString(request.gpsData());
        GpsRequest startPoint = request.gpsData().getFirst();
        List<Integer> segmentPaces = calculateQuarterPaces(request.gpsData(), request.distance());
        String region;
        try {
            region = regionFinderByPoint.getRegion(startPoint.longitude(), startPoint.latitude());
        } catch (Exception e) {
            region = "지역 정보 없음";
        }

        Integer result = recordRepository.insertRecord(
                userId,
                request.courseId(),
                request.crewId(),
                request.name(),
                request.startTime(),
                request.averagePace(),
                request.averageHeartRate(),
                request.distance(),
                request.elapsedTime(),
                request.runningShoes(),
                request.calories(),
                startPoint.longitude(),
                startPoint.latitude(),
                gpsData.toText(),
                region,
                segmentPaces.toString()
        );

        if (result == 0) {
            throw new IllegalArgumentException("기록 저장에 실패했습니다.");
        }

        if (request.courseId() != null) {
            courseRepository.increaseRunCount(request.courseId());
        }

        return recordRepository.findMaxRecordIdByUserId(userId);
    }

    //periodType에 맞게 기록들 리턴
    @Transactional(readOnly = true)
    public Page<BriefRecordResponse> getUserRecords(BriefRecordRequest request) {
        Long userId = userProvider.getUserId();

        Pageable pageable = PageRequest.of(request.page(), request.size());

        if (request.period() == PeriodType.ALL) {
            Page<BriefRecordProjection> recordPage = recordRepository.findRecordsByUserId(userId, pageable);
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
            .findRecordsByDate(userId, startDate, now, pageable);

        return recordPage.map(BriefRecordResponse::new);
    }

    //상세 기록 리턴
    @Transactional(readOnly = true)
    public RecordDetailResponse getRecordDetail(Long id) {
        Record record = recordRepository.findRecordDetail(id)
            .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 러닝 기록입니다. ID: " + id));

        List<BriefGpsResponse> gpsData = gpsConverter.convertWktToBriefList(record.getGpsData());
        List<Integer> segmentPacesList = parseSegmentPaces(record.getSegmentPaces());
        return new RecordDetailResponse(
            record.getId(),
            record.getCourseId(),
            record.getCrewId(),
            record.getName(),
            record.getStartTime(),
            record.getAveragePace(),
            record.getDistance(),
            record.getElapsedTime(),
            record.getRunningShoes(),
            record.getCalories(),
            gpsData,
            record.getRegion(),
            segmentPacesList,
            findFastestPace(segmentPacesList),
            findSlowestPace((segmentPacesList))
        );
    }

    //기록 삭제
    @Transactional
    public void deleteRecord(Long id) {
        if (recordRepository.deleteRecord(id) == 0) {
            throw new IllegalArgumentException("삭제하려는 기록이 존재하지 않습니다. ID: " + id);
        }
    }

    @Transactional(readOnly = true)
    public ProfileSummaryResponse getProfileSummary(PeriodType period) {

        Long userId = userProvider.getUserId();

        ProfileSummaryProjection projection =
            recordRepository.findProfileSummary(
                userId,
                period.name()
            );

        return new ProfileSummaryResponse(
            projection.getRunCount(),
            projection.getTotalDistance()
        );
    }

    //내부 로직
    //구간별 페이스
    private List<Integer> calculateQuarterPaces(List<GpsRequest> gpsData, double totalDistance) {
        if (gpsData == null || gpsData.size() < 2) {
            return List.of(0, 0, 0, 0);
        }

        if (totalDistance <= 0) {
            return List.of(0, 0, 0, 0);
        }

        double quarterDistance = totalDistance * 1000 / 4.0; // totalDistance(km) → meters

        List<Integer> paces = new ArrayList<>();

        double accumulatedDistance = 0.0;
        int segmentStartIndex = 0;
        int segmentIndex = 1;

        for (int i = 1; i < gpsData.size() && segmentIndex <= 4; i++) {
            GpsRequest prev = gpsData.get(i - 1);
            GpsRequest curr = gpsData.get(i);

            accumulatedDistance += calculateDistanceMeter(prev, curr);

            while (segmentIndex <= 4 && accumulatedDistance >= quarterDistance * segmentIndex) {
                LocalDateTime start = gpsData.get(segmentStartIndex).timestamp();
                LocalDateTime end = gpsData.get(i).timestamp();

                long seconds = Duration.between(start, end).toSeconds();

                if (seconds <= 0) {
                    paces.add(0);
                } else {
                    double pace = seconds / (quarterDistance / 1000.0);
                    paces.add((int) Math.round(pace));
                }

                segmentStartIndex = i;
                segmentIndex++;
            }
        }

        if (paces.size() == 3) {
            LocalDateTime start = gpsData.get(segmentStartIndex).timestamp();
            LocalDateTime end = gpsData.get(gpsData.size() - 1).timestamp();
            long seconds = Duration.between(start, end).toSeconds();
            if (seconds <= 0) {
                paces.add(0);
            } else {
                double pace = seconds / (quarterDistance / 1000.0);
                paces.add((int) Math.round(pace));
            }
        }

        while (paces.size() < 4) {
            paces.add(0);
        }

        return paces;
    }

    //좌표기반으로 거리 계산
    private double calculateDistanceMeter(GpsRequest a, GpsRequest b) {
        final double earthRadius = 6371000;

        double lat1 = Math.toRadians(a.latitude());
        double lat2 = Math.toRadians(b.latitude());
        double deltaLat = Math.toRadians(b.latitude() - a.latitude());
        double deltaLng = Math.toRadians(b.longitude() - a.longitude());

        double h = Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2)
            + Math.cos(lat1) * Math.cos(lat2)
            * Math.sin(deltaLng / 2) * Math.sin(deltaLng / 2);

        return earthRadius * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
    }

    private double calculateTotalDistanceMeter(List<GpsRequest> gpsData) {
        double totalDistance = 0.0;

        for (int i = 1; i < gpsData.size(); i++) {
            GpsRequest prev = gpsData.get(i - 1);
            GpsRequest curr = gpsData.get(i);

            totalDistance += calculateDistanceMeter(prev, curr);
        }

        return totalDistance;
    }

    private List<Integer> parseSegmentPaces(String segmentPaces) {
        if (segmentPaces == null || segmentPaces.isBlank()) {
            return List.of();
        }

        return Arrays.stream(
                segmentPaces
                    .replace("[", "")
                    .replace("]", "")
                    .split(",")
            )
            .map(String::trim)
            .filter(value -> !value.isBlank())
            .map(Integer::parseInt)
            .toList();
    }

    private Integer findFastestPace(List<Integer> segmentPaces) {
        return segmentPaces.stream()
            .min(Comparator.naturalOrder())
            .orElse(null);
    }

    private Integer findSlowestPace(List<Integer> segmentPaces) {
        return segmentPaces.stream()
            .max(Comparator.naturalOrder())
            .orElse(null);
    }

    private int calculateTotalTimeSecond(List<GpsRequest> gpsData) {
        LocalDateTime startTimeMs = gpsData.getFirst().timestamp();
        LocalDateTime endTimeMs = gpsData.getLast().timestamp();
        long totalTimeSecond = Duration.between(startTimeMs, endTimeMs).toSeconds();

        return (int)totalTimeSecond;
    }

    //칼로리 계산, 몸무게는 기본 70으로 인자 넣어주자
    private int calculateCalories(double distanceKm, double weightKg) {
        if (distanceKm <= 0 || weightKg <= 0) {
            return 0;
        }

        double calories = weightKg * distanceKm * 1.036;

        return (int) Math.round(calories);
    }
}
