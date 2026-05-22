package com.shaperun.domain.course.dto.response;

import com.shaperun.domain.course.dto.projection.CourseSearchProjection;
import com.shaperun.global.common.BriefGpsResponse;
import com.shaperun.global.common.GpsConverter;
import lombok.Getter;

import java.util.List;

@Getter
public class CourseFindResponse {

    private final Long id;
    private final String name;
    private final List<BriefGpsResponse> gpsData;
    private final String region;
    private final Double distance;
    private final Integer likes;
    private final Double distanceFromUser;
    private final Boolean isOfficial;
    private final Integer runCount;

    public CourseFindResponse(
        CourseSearchProjection projection,
        GpsConverter gpsConverter
    ) {
        this.id = projection.getId();
        this.name = projection.getName();
        this.gpsData = gpsConverter.convertWktToBriefList(projection.getGpsData());
        this.region = projection.getRegion();
        this.distance = projection.getDistance();
        this.likes = projection.getLikes();
        this.distanceFromUser = projection.getDistanceFromUser();
        this.isOfficial = projection.getIsOfficial();
        this.runCount = projection.getRunCount() != null ? projection.getRunCount() : 0;
    }
}
