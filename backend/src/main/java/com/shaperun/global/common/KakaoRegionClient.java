package com.shaperun.global.common;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class KakaoRegionClient implements RegionFinderByPoint {

    private final RestClient restClient;
    private final String restApiKey;

    public KakaoRegionClient(
        @Value("${REST_API_KEY}") String restApiKey
    ) {
        this.restClient = RestClient.builder()
            .baseUrl("https://dapi.kakao.com")
            .build();
        this.restApiKey = restApiKey;
    }

    public String getRegion(double longitude, double latitude) {
        KakaoRegionResponse response = restClient.get()
            .uri(uriBuilder -> uriBuilder
                .path("/v2/local/geo/coord2regioncode.json")
                .queryParam("x", longitude)
                .queryParam("y", latitude)
                .build())
            .header("Authorization", "KakaoAK " + restApiKey)
            .retrieve()
            .body(KakaoRegionResponse.class);

        if (response == null || response.documents() == null || response.documents().isEmpty()) {
            return "지역 정보 없음";
        }

        return response.documents().getFirst().region1DepthName()
            + " "
            + response.documents().getFirst().region2DepthName();
    }
}
