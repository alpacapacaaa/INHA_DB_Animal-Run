package com.shaperun.domain.course.dto.request;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CourseFindRequest {

    private String region;

    private String shape;

    private String name;

    private Integer difficulty;

    private Double distance;

    private String sort = "latest";

    private Double latitude;

    private Double longitude;

    private int page = 0;

    private int size = 10;
}
