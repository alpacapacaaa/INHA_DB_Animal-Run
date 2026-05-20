package com.shaperun.domain.course.dto.projection;

public interface CourseDetailProjection {
    Long getId();
    Boolean getIsOfficial();
    String getName();
    String getRegion();
    String getGpsData();
    Double getDistance();
    Double getDistanceFromUser();
    String getDescription();
    Integer getLikes();
    Integer getRunCount();
    String getCaution();

}
