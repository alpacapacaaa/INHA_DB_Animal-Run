package com.shaperun.domain.course.dto.projection;

import org.locationtech.jts.geom.LineString;

public interface CourseDetailProjection {
    String getName();
    String getRegion();
    LineString getGpsData();
    Double getDistance();
    Integer getDifficulty();
    Double getGradeByUser();
    String getDescription();
    Double getGradeByOfficial();

}
