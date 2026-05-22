package com.shaperun.domain.course.dto.projection;

public interface CourseSearchProjection {
    Long getId();
    String getName();
    String getGpsData();
    String getRegion();
    Double getDistance();
    Integer getLikes();
    Boolean getIsOfficial();
    Double getDistanceFromUser();
    Integer getRunCount();
}
