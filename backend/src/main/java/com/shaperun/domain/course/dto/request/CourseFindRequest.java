package com.shaperun.domain.course.dto.request;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CourseFindRequest {

    private String region;

    private String shape;

    //private String name;

    private Double distance;
    private Integer likesFilter;
    private String sort = "distance"; //거리순,좋아요순

    private Double latitude;
    private Double longitude; //자신의 위치
    private Boolean isOfficial;

    private int page = 0;

    private int size = 10;
}
