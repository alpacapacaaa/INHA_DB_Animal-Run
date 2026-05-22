package com.shaperun.global.exception;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum ErrorCode {

    // Common
    INVALID_INPUT(400, "잘못된 입력값입니다."),
    UNAUTHORIZED(401, "인증이 필요합니다."),
    FORBIDDEN(403, "접근 권한이 없습니다."),
    NOT_FOUND(404, "리소스를 찾을 수 없습니다."),
    INTERNAL_SERVER_ERROR(500, "서버 오류가 발생했습니다."),

    // User
    USER_NOT_FOUND(404, "사용자를 찾을 수 없습니다."),
    USER_ID_DUPLICATE(409, "이미 사용 중인 아이디입니다."),
    EMAIL_DUPLICATE(409, "이미 사용 중인 이메일입니다."),
    INVALID_PASSWORD(401, "비밀번호가 올바르지 않습니다."),

    // JWT
    INVALID_TOKEN(401, "유효하지 않은 토큰입니다."),
    EXPIRED_TOKEN(401, "만료된 토큰입니다."),

    // Room
    ROOM_NOT_FOUND(404, "방을 찾을 수 없습니다."),
    ROOM_TITLE_DUPLICATE(409, "이미 사용 중인 방 이름입니다."),
    ROOM_PASSWORD_INCORRECT(401, "방 비밀번호가 올바르지 않습니다."),
    ALREADY_IN_ROOM(409, "이미 참여한 방입니다."),
    NOT_ROOM_MEMBER(404, "방 멤버가 아닙니다."),
    NOT_ROOM_HOST(403, "방장만 가능한 작업입니다."),
    ROOM_HOST_CANNOT_LEAVE(400, "방장은 위임 후 나갈 수 있습니다."),
    CANNOT_KICK_SELF(400, "자신은 추방할 수 없습니다."),
    ROOM_FULL(400, "방 정원이 초과되었습니다."),

    // Shoe
    SHOE_NOT_FOUND(404, "러닝화를 찾을 수 없습니다."),

    // Notice
    NOTICE_NOT_FOUND(404, "공지를 찾을 수 없습니다."),

    // Vote
    VOTE_NOT_FOUND(404, "투표를 찾을 수 없습니다."),
    VOTE_OPTION_NOT_FOUND(404, "투표 선택지를 찾을 수 없습니다."),
    ALREADY_VOTED(409, "이미 투표에 참여했습니다."),
    VOTE_CLOSED(400, "마감된 투표입니다."),
    INVALID_VOTE_OPTION(400, "해당 투표의 선택지가 아닙니다.");

    private final int status;
    private final String message;
}
