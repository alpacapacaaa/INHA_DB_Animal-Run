package com.shaperun.domain.course.dto.projection;

import org.locationtech.jts.geom.LineString;

public interface CourseSearchProjection {
    Long getId();
    String getName();
    LineString getGpsData();
    String getShape();
    String getRegion();
    Integer getRunCount();
    Double getDistance();
    Integer getLikes();
    Double getGradeByUser();

}
