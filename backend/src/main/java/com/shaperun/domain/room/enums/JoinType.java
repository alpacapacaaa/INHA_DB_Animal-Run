package com.shaperun.domain.room.enums;

import com.fasterxml.jackson.annotation.JsonValue;

public enum JoinType {
    PASSWORD, APPROVAL;

    @JsonValue
    public String getValue() {
        return this.name().toLowerCase();
    }
}
