package com.shaperun.domain.course.dto.response;

import com.shaperun.domain.course.entity.Course;
import com.shaperun.global.common.BriefGpsResponse;
import com.shaperun.global.common.GpsConverter;
import lombok.Getter;

import java.util.List;

@Getter
public class CourseDetailResponse {
    private final List<BriefGpsResponse> gpsData;
    private final Double distance;
    private final String description;
    private final Double gradeByOfficial;
    private final Double gradeByUser;

    public CourseDetailResponse(Course course, GpsConverter gpsConverter) {
        this.gpsData = gpsConverter.convertWktToBriefList(course.getGpsData());
        this.distance = course.getDistance();
        this.description = course.getDescription();
        this.gradeByOfficial = course.getGradeByOfficial();
        this.gradeByUser = course.getGradeByUser();
    }
}
