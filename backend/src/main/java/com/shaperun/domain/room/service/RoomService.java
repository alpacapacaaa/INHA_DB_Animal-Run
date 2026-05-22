package com.shaperun.domain.room.service;

import com.shaperun.domain.room.converter.RoomConverter;
import com.shaperun.domain.room.dto.RoomRequestDto;
import com.shaperun.domain.room.dto.RoomResponseDto;
import com.shaperun.domain.room.entity.JoinRequest;
import com.shaperun.domain.room.entity.Room;
import com.shaperun.domain.room.entity.RoomMember;
import com.shaperun.domain.room.enums.JoinType;
import com.shaperun.domain.room.enums.RoomRole;
import com.shaperun.domain.room.repository.JoinRequestRepository;
import com.shaperun.domain.room.repository.RoomMemberRepository;
import com.shaperun.domain.room.repository.RoomNoticeRepository;
import com.shaperun.domain.room.repository.RoomRepository;
import com.shaperun.domain.room.repository.RoomVoteRepository;
import com.shaperun.domain.room.repository.VoteOptionRepository;
import com.shaperun.domain.room.repository.VoteResultRepository;
import com.shaperun.domain.user.entity.User;
import com.shaperun.domain.user.repository.UserRepository;
import com.shaperun.global.exception.CustomException;
import com.shaperun.global.exception.ErrorCode;
import java.security.SecureRandom;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class RoomService {

    private static final String INVITE_CODE_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    private static final int INVITE_CODE_LENGTH = 4;

    private final RoomRepository roomRepository;
    private final RoomMemberRepository roomMemberRepository;
    private final JoinRequestRepository joinRequestRepository;
    private final RoomNoticeRepository roomNoticeRepository;
    private final RoomVoteRepository roomVoteRepository;
    private final VoteOptionRepository voteOptionRepository;
    private final VoteResultRepository voteResultRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public List<RoomResponseDto.RoomListItem> getMyRooms(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new CustomException(ErrorCode.USER_NOT_FOUND));
        return roomMemberRepository.findByUserId(user.getUserId()).stream()
                .map(m -> roomRepository.findById(m.getRoomId())
                        .map(room -> RoomConverter.toRoomListItem(
                                room, (int) roomMemberRepository.countByRoomId(room.getRoomId()), m.getRole()))
                        .orElseThrow(() -> new CustomException(ErrorCode.ROOM_NOT_FOUND)))
                .toList();
    }

    public RoomResponseDto.RoomListResponse getRooms(Pageable pageable) {
        Page<Room> page = roomRepository.findAll(pageable);
        List<RoomResponseDto.RoomListItem> content = page.getContent().stream()
                .map(room -> RoomConverter.toRoomListItem(
                        room, (int) roomMemberRepository.countByRoomId(room.getRoomId()), null))
                .toList();
        return RoomResponseDto.RoomListResponse.builder()
                .pageNumber(page.getNumber())
                .totalPages(page.getTotalPages())
                .totalRooms(page.getTotalElements())
                .content(content)
                .build();
    }

    public RoomResponseDto.RoomDetailResponse getRoomDetail(Long roomId) {
        Room room = roomRepository.findById(roomId)
                .orElseThrow(() -> new CustomException(ErrorCode.ROOM_NOT_FOUND));
        List<RoomResponseDto.RoomMemberInfo> members = roomMemberRepository.findByRoomId(roomId)
                .stream()
                .map(m -> {
                    User user = userRepository.findById(m.getUserId())
                            .orElseThrow(() -> new CustomException(ErrorCode.USER_NOT_FOUND));
                    return RoomConverter.toRoomMemberInfo(m, user.getUserName());
                })
                .toList();
        List<RoomResponseDto.JoinRequestInfo> pendingRequests = joinRequestRepository.findByRoomId(roomId)
                .stream()
                .map(req -> {
                    User user = userRepository.findById(req.getUserId())
                            .orElseThrow(() -> new CustomException(ErrorCode.USER_NOT_FOUND));
                    return RoomConverter.toJoinRequestInfo(req, user.getUserName());
                })
                .toList();
        return RoomConverter.toRoomDetailResponse(room, members, pendingRequests);
    }

    @Transactional
    public RoomResponseDto.CreateRoomResponse createRoom(String email, RoomRequestDto.CreateRoomRequest req) {
        User host = userRepository.findByEmail(email)
                .orElseThrow(() -> new CustomException(ErrorCode.USER_NOT_FOUND));
        String encodedPassword = req.getJoinType() == JoinType.PASSWORD
                ? passwordEncoder.encode(req.getPassword()) : null;
        Room room = roomRepository.save(RoomConverter.toRoom(req, generateInviteCode(), encodedPassword));
        roomMemberRepository.save(RoomConverter.toRoomMember(host.getUserId(), room.getRoomId(), RoomRole.HOST));
        return RoomConverter.toCreateRoomResponse(room);
    }

    @Transactional
    public void joinByInviteCode(String email, RoomRequestDto.JoinByInviteRequest req) {
        Room room = roomRepository.findByInviteCode(req.getInviteCode())
                .orElseThrow(() -> new CustomException(ErrorCode.ROOM_NOT_FOUND));
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new CustomException(ErrorCode.USER_NOT_FOUND));
        if (roomMemberRepository.existsByRoomIdAndUserId(room.getRoomId(), user.getUserId())) {
            throw new CustomException(ErrorCode.ALREADY_IN_ROOM);
        }
        if (roomMemberRepository.countByRoomId(room.getRoomId()) >= room.getMaxParticipants()) {
            throw new CustomException(ErrorCode.ROOM_FULL);
        }
        roomMemberRepository.save(RoomConverter.toRoomMember(user.getUserId(), room.getRoomId(), RoomRole.MEMBER));
    }

    @Transactional
    public void joinRoom(String email, Long roomId, RoomRequestDto.JoinRoomRequest req) {
        Room room = roomRepository.findById(roomId)
                .orElseThrow(() -> new CustomException(ErrorCode.ROOM_NOT_FOUND));
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new CustomException(ErrorCode.USER_NOT_FOUND));
        if (roomMemberRepository.existsByRoomIdAndUserId(roomId, user.getUserId())) {
            throw new CustomException(ErrorCode.ALREADY_IN_ROOM);
        }
        if (roomMemberRepository.countByRoomId(roomId) >= room.getMaxParticipants()) {
            throw new CustomException(ErrorCode.ROOM_FULL);
        }
        if (room.getJoinType() == JoinType.PASSWORD
                && !passwordEncoder.matches(req.getPassword(), room.getPassword())) {
            throw new CustomException(ErrorCode.ROOM_PASSWORD_INCORRECT);
        }
        roomMemberRepository.save(RoomConverter.toRoomMember(user.getUserId(), roomId, RoomRole.MEMBER));
    }

    @Transactional
    public void requestJoin(String email, Long roomId) {
        roomRepository.findById(roomId)
                .orElseThrow(() -> new CustomException(ErrorCode.ROOM_NOT_FOUND));
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new CustomException(ErrorCode.USER_NOT_FOUND));
        if (roomMemberRepository.existsByRoomIdAndUserId(roomId, user.getUserId())) {
            throw new CustomException(ErrorCode.ALREADY_IN_ROOM);
        }
        if (joinRequestRepository.existsByRoomIdAndUserId(roomId, user.getUserId())) {
            throw new CustomException(ErrorCode.ALREADY_IN_ROOM);
        }
        joinRequestRepository.save(JoinRequest.builder()
                .roomId(roomId)
                .userId(user.getUserId())
                .build());
    }

    @Transactional
    public void handleJoinRequest(String email, Long roomId, Long requestId,
            RoomRequestDto.HandleJoinRequest req) {
        Room room = roomRepository.findById(roomId)
                .orElseThrow(() -> new CustomException(ErrorCode.ROOM_NOT_FOUND));
        User host = userRepository.findByEmail(email)
                .orElseThrow(() -> new CustomException(ErrorCode.USER_NOT_FOUND));
        RoomMember hostMember = roomMemberRepository.findByRoomIdAndUserId(roomId, host.getUserId())
                .orElseThrow(() -> new CustomException(ErrorCode.NOT_ROOM_MEMBER));
        if (hostMember.getRole() != RoomRole.HOST) {
            throw new CustomException(ErrorCode.NOT_ROOM_HOST);
        }
        JoinRequest joinRequest = joinRequestRepository.findById(requestId)
                .orElseThrow(() -> new CustomException(ErrorCode.NOT_FOUND));
        if (req.getAccept()) {
            if (roomMemberRepository.countByRoomId(roomId) >= room.getMaxParticipants()) {
                throw new CustomException(ErrorCode.ROOM_FULL);
            }
            roomMemberRepository.save(
                    RoomConverter.toRoomMember(joinRequest.getUserId(), roomId, RoomRole.MEMBER));
        }
        joinRequestRepository.delete(joinRequest);
    }

    @Transactional
    public void leaveRoom(String email, Long roomId) {
        roomRepository.findById(roomId)
                .orElseThrow(() -> new CustomException(ErrorCode.ROOM_NOT_FOUND));
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new CustomException(ErrorCode.USER_NOT_FOUND));
        RoomMember member = roomMemberRepository.findByRoomIdAndUserId(roomId, user.getUserId())
                .orElseThrow(() -> new CustomException(ErrorCode.NOT_ROOM_MEMBER));
        if (member.getRole() == RoomRole.HOST) {
            throw new CustomException(ErrorCode.ROOM_HOST_CANNOT_LEAVE);
        }
        roomMemberRepository.deleteByRoomIdAndUserId(roomId, user.getUserId());
    }

    @Transactional
    public void deleteRoom(String email, Long roomId) {
        roomRepository.findById(roomId)
                .orElseThrow(() -> new CustomException(ErrorCode.ROOM_NOT_FOUND));
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new CustomException(ErrorCode.USER_NOT_FOUND));
        RoomMember hostMember = roomMemberRepository.findByRoomIdAndUserId(roomId, user.getUserId())
                .orElseThrow(() -> new CustomException(ErrorCode.NOT_ROOM_MEMBER));
        if (hostMember.getRole() != RoomRole.HOST) {
            throw new CustomException(ErrorCode.NOT_ROOM_HOST);
        }
        roomVoteRepository.findByRoomIdOrderByCreatedAtDesc(roomId).forEach(vote -> {
            voteResultRepository.findByVoteId(vote.getVoteId()).forEach(voteResultRepository::delete);
            voteOptionRepository.findByVoteId(vote.getVoteId()).forEach(voteOptionRepository::delete);
            roomVoteRepository.delete(vote);
        });
        roomNoticeRepository.findByRoomIdOrderByCreatedAtAsc(roomId).forEach(roomNoticeRepository::delete);
        joinRequestRepository.findByRoomId(roomId).forEach(joinRequestRepository::delete);
        roomMemberRepository.findByRoomId(roomId).forEach(roomMemberRepository::delete);
        roomRepository.deleteById(roomId);
    }

    @Transactional
    public void delegateHost(String email, Long roomId, Long newHostId) {
        roomRepository.findById(roomId)
                .orElseThrow(() -> new CustomException(ErrorCode.ROOM_NOT_FOUND));
        User currentHost = userRepository.findByEmail(email)
                .orElseThrow(() -> new CustomException(ErrorCode.USER_NOT_FOUND));
        RoomMember hostMember = roomMemberRepository.findByRoomIdAndUserId(roomId, currentHost.getUserId())
                .orElseThrow(() -> new CustomException(ErrorCode.NOT_ROOM_MEMBER));
        if (hostMember.getRole() != RoomRole.HOST) {
            throw new CustomException(ErrorCode.NOT_ROOM_HOST);
        }
        RoomMember newHost = roomMemberRepository.findByRoomIdAndUserId(roomId, newHostId)
                .orElseThrow(() -> new CustomException(ErrorCode.NOT_ROOM_MEMBER));
        hostMember.updateRole(RoomRole.MEMBER);
        newHost.updateRole(RoomRole.HOST);
    }

    @Transactional
    public void kickMember(String email, Long roomId, Long targetUserId) {
        roomRepository.findById(roomId)
                .orElseThrow(() -> new CustomException(ErrorCode.ROOM_NOT_FOUND));
        User host = userRepository.findByEmail(email)
                .orElseThrow(() -> new CustomException(ErrorCode.USER_NOT_FOUND));
        RoomMember hostMember = roomMemberRepository.findByRoomIdAndUserId(roomId, host.getUserId())
                .orElseThrow(() -> new CustomException(ErrorCode.NOT_ROOM_MEMBER));
        if (hostMember.getRole() != RoomRole.HOST) {
            throw new CustomException(ErrorCode.NOT_ROOM_HOST);
        }
        if (host.getUserId().equals(targetUserId)) {
            throw new CustomException(ErrorCode.CANNOT_KICK_SELF);
        }
        if (!roomMemberRepository.existsByRoomIdAndUserId(roomId, targetUserId)) {
            throw new CustomException(ErrorCode.NOT_ROOM_MEMBER);
        }
        roomMemberRepository.deleteByRoomIdAndUserId(roomId, targetUserId);
    }

    private String generateInviteCode() {
        SecureRandom random = new SecureRandom();
        String code;
        do {
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < INVITE_CODE_LENGTH; i++) {
                sb.append(INVITE_CODE_CHARS.charAt(random.nextInt(INVITE_CODE_CHARS.length())));
            }
            code = sb.toString();
        } while (roomRepository.existsByInviteCode(code));
        return code;
    }
}
