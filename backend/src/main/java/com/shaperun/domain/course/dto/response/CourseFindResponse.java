package com.shaperun.domain.course.dto.response;

import com.shaperun.domain.course.dto.projection.CourseSearchProjection;
import lombok.Getter;
import org.locationtech.jts.geom.LineString;

@Getter
public class CourseFindResponse {

    private final Long id;
    private final String name;
    private final LineString gpsData;
    private final String shape;
    private final String region;
    private final Integer runCount;
    private final Double distance;
    private final Integer likes;
    private final Double gradeByUser;

    public CourseFindResponse(CourseSearchProjection projection) {
        this.id = projection.getId();
        this.name = projection.getName();
        this.gpsData = projection.getGpsData();
        this.shape = projection.getShape();
        this.region = projection.getRegion();
        this.runCount = projection.getRunCount();
        this.distance = projection.getDistance();
        this.likes = projection.getLikes();
        this.gradeByUser = projection.getGradeByUser();
    }
}
