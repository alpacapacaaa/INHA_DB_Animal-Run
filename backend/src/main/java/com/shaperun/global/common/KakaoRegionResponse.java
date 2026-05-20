package com.shaperun.global.common;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

public record KakaoRegionResponse(
    List<Document> documents
) {
    public record Document(
        @JsonProperty("region_type")
        String regionType,

        @JsonProperty("address_name")
        String addressName,

        @JsonProperty("region_1depth_name")
        String region1DepthName,

        @JsonProperty("region_2depth_name")
        String region2DepthName,

        @JsonProperty("region_3depth_name")
        String region3DepthName
    ) {
    }
}
