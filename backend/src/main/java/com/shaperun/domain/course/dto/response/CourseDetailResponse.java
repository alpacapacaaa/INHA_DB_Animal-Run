package com.shaperun.domain.course.dto.response;

import com.shaperun.domain.course.dto.projection.CourseDetailProjection;
import com.shaperun.domain.course.entity.Course;
import com.shaperun.global.common.BriefGpsResponse;
import com.shaperun.global.common.GpsConverter;
import lombok.Getter;

import java.util.List;

@Getter
public class CourseDetailResponse {
    private final Long id;
    private final List<BriefGpsResponse> gpsData;
    private final Double distance;
    private final String description;
    private final Boolean isOfficial;
    private final String name;
    private final String region;
    private final Double distanceFromUser;
    private final Integer likes;
    private final Integer runCount;
    private final String caution;

    public CourseDetailResponse(CourseDetailProjection projection, GpsConverter gpsConverter) {
        this.id = projection.getId();
        this.gpsData = gpsConverter.convertWktToBriefList(projection.getGpsData());
        this.distance = projection.getDistance();
        this.description = projection.getDescription();
        this.isOfficial = projection.getIsOfficial();
        this.name = projection.getName();
        this.region = projection.getRegion();
        this.distanceFromUser = projection.getDistanceFromUser();
        this.likes = projection.getLikes();
        this.runCount = projection.getRunCount();
        this.caution = projection.getCaution();
    }
}
