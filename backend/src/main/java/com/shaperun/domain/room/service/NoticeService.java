package com.shaperun.domain.room.service;

import com.shaperun.domain.room.dto.NoticeDto;
import com.shaperun.domain.room.entity.RoomMember;
import com.shaperun.domain.room.entity.RoomNotice;
import com.shaperun.domain.room.enums.RoomRole;
import com.shaperun.domain.room.repository.RoomMemberRepository;
import com.shaperun.domain.room.repository.RoomNoticeRepository;
import com.shaperun.domain.room.repository.RoomRepository;
import com.shaperun.domain.user.entity.User;
import com.shaperun.domain.user.repository.UserRepository;
import com.shaperun.global.exception.CustomException;
import com.shaperun.global.exception.ErrorCode;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class NoticeService {

    private final RoomRepository roomRepository;
    private final RoomMemberRepository roomMemberRepository;
    private final RoomNoticeRepository roomNoticeRepository;
    private final UserRepository userRepository;

    public List<NoticeDto.Response> getNotices(String email, Long roomId) {
        roomRepository.findById(roomId)
                .orElseThrow(() -> new CustomException(ErrorCode.ROOM_NOT_FOUND));
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new CustomException(ErrorCode.USER_NOT_FOUND));
        if (!roomMemberRepository.existsByRoomIdAndUserId(roomId, user.getUserId())) {
            throw new CustomException(ErrorCode.NOT_ROOM_MEMBER);
        }
        return roomNoticeRepository.findByRoomIdOrderByCreatedAtAsc(roomId).stream()
                .map(n -> {
                    User author = userRepository.findById(n.getAuthorId())
                            .orElseThrow(() -> new CustomException(ErrorCode.USER_NOT_FOUND));
                    return toResponse(n, author.getUserName());
                })
                .toList();
    }

    @Transactional
    public NoticeDto.Response createNotice(String email, Long roomId, NoticeDto.CreateRequest req) {
        roomRepository.findById(roomId)
                .orElseThrow(() -> new CustomException(ErrorCode.ROOM_NOT_FOUND));
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new CustomException(ErrorCode.USER_NOT_FOUND));
        RoomMember member = roomMemberRepository.findByRoomIdAndUserId(roomId, user.getUserId())
                .orElseThrow(() -> new CustomException(ErrorCode.NOT_ROOM_MEMBER));
        if (member.getRole() != RoomRole.HOST) {
            throw new CustomException(ErrorCode.NOT_ROOM_HOST);
        }
        RoomNotice notice = roomNoticeRepository.save(
                RoomNotice.builder()
                        .roomId(roomId)
                        .authorId(user.getUserId())
                        .text(req.getText())
                        .build());
        return toResponse(notice, user.getUserName());
    }

    @Transactional
    public void deleteNotice(String email, Long roomId, Long noticeId) {
        roomRepository.findById(roomId)
                .orElseThrow(() -> new CustomException(ErrorCode.ROOM_NOT_FOUND));
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new CustomException(ErrorCode.USER_NOT_FOUND));
        RoomMember member = roomMemberRepository.findByRoomIdAndUserId(roomId, user.getUserId())
                .orElseThrow(() -> new CustomException(ErrorCode.NOT_ROOM_MEMBER));
        if (member.getRole() != RoomRole.HOST) {
            throw new CustomException(ErrorCode.NOT_ROOM_HOST);
        }
        RoomNotice notice = roomNoticeRepository.findById(noticeId)
                .orElseThrow(() -> new CustomException(ErrorCode.NOTICE_NOT_FOUND));
        roomNoticeRepository.delete(notice);
    }

    private NoticeDto.Response toResponse(RoomNotice notice, String authorName) {
        return NoticeDto.Response.builder()
                .id(notice.getNoticeId())
                .senderId(notice.getAuthorId())
                .senderName(authorName)
                .text(notice.getText())
                .sentAt(notice.getCreatedAt().toString())
                .build();
    }
}
