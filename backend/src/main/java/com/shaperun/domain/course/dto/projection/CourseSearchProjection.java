package com.shaperun.domain.course.dto.projection;

public interface CourseSearchProjection {
    Long getId();
    String getName();
    String getGpsData();
    String getShape();
    String getRegion();
    Double getDistance();
    Integer getLikes();

}
