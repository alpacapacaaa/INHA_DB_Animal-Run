package com.shaperun.domain.room.enums;

import com.fasterxml.jackson.annotation.JsonValue;

public enum RoomRole {
    HOST, MEMBER;

    @JsonValue
    public String getValue() {
        return this.name().toLowerCase();
    }
}
