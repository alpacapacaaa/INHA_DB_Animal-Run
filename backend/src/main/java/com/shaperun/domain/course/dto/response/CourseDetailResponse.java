package com.shaperun.domain.course.dto.response;

import com.shaperun.domain.course.dto.projection.CourseDetailProjection;
import lombok.Getter;
import org.locationtech.jts.geom.LineString;

@Getter
public class CourseDetailResponse {
    private final LineString gpsData;
    private final Double distance;
    private final Integer difficulty;
    private final String description;
    private final Double gradeByOfficial;
    private final Double gradeByUser;

    public CourseDetailResponse(CourseDetailProjection projection) {
        this.gpsData = projection.getGpsData();
        this.distance = projection.getDistance();
        this.difficulty = projection.getDifficulty();
        this.description = projection.getDescription();
        this.gradeByOfficial = projection.getGradeByOfficial();
        this.gradeByUser = projection.getGradeByUser();
    }
}
