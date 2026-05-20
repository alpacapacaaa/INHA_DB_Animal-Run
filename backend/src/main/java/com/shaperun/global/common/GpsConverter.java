package com.shaperun.global.common;

import org.locationtech.jts.geom.Coordinate;
import org.locationtech.jts.geom.Geometry;
import org.locationtech.jts.geom.GeometryFactory;
import org.locationtech.jts.geom.LineString;
import org.locationtech.jts.geom.PrecisionModel;
import org.locationtech.jts.io.WKTReader;
import org.springframework.stereotype.Component;

import java.util.Collections;
import java.util.List;

import java.util.Arrays;

@Component
public class GpsConverter {

    private final GeometryFactory geometryFactory = new GeometryFactory(new PrecisionModel(), 4326);

    public LineString convertToLineString(List<GpsRequest> gpsPoints) {

        if (gpsPoints == null || gpsPoints.size() < 2) {
            throw new IllegalArgumentException("경로를 생성하려면 최소 2개 이상의 좌표가 필요합니다.");
        }

        Coordinate[] coordinates = gpsPoints.stream()
            //첫 파라미터는 X(경도), 두 번째는 Y(위도)
            .map(point -> new Coordinate(point.longitude(), point.latitude()))
            .toArray(Coordinate[]::new);

        return geometryFactory.createLineString(coordinates);
    }

    public List<BriefGpsResponse> convertWktToBriefList(String gpsData) {
        if (gpsData == null || gpsData.isBlank()) {
            return Collections.emptyList();
        }

        try {
            Geometry geometry = new WKTReader().read(gpsData);

            if (!(geometry instanceof LineString lineString)) {
                throw new IllegalArgumentException("gpsData가 LineString 형식이 아닙니다.");
            }

            return Arrays.stream(lineString.getCoordinates())
                .map(coordinate -> new BriefGpsResponse(
                    coordinate.y, // latitude
                    coordinate.x  // longitude
                ))
                .toList();

        } catch (Exception e) {
            throw new RuntimeException("WKT GPS 데이터를 리스트로 변환하는 중 오류가 발생했습니다.", e);
        }
    }
}
