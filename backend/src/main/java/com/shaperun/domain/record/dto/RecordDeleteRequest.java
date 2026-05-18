package com.shaperun.domain.record.dto;

import java.util.List;

public record RecordDeleteRequest(
        List<Long> recordIds
) {


}
//아직 사용 안함
