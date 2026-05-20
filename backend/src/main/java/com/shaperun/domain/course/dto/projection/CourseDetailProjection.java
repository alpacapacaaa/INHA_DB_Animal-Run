package com.shaperun.domain.course.dto.projection;

public interface CourseDetailProjection {
    String getName();
    String getRegion();
    String getGpsData();
    Double getDistance();
    Double getGradeByUser();
    String getDescription();
    Double getGradeByOfficial();

}
