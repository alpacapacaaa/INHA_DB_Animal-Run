package com.shaperun.domain.room.service;

import com.shaperun.domain.room.dto.VoteDto;
import com.shaperun.domain.room.entity.RoomMember;
import com.shaperun.domain.room.entity.RoomVote;
import com.shaperun.domain.room.entity.VoteOption;
import com.shaperun.domain.room.entity.VoteResult;
import com.shaperun.domain.room.enums.RoomRole;
import com.shaperun.domain.room.repository.RoomMemberRepository;
import com.shaperun.domain.room.repository.RoomRepository;
import com.shaperun.domain.room.repository.RoomVoteRepository;
import com.shaperun.domain.room.repository.VoteOptionRepository;
import com.shaperun.domain.room.repository.VoteResultRepository;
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
public class VoteService {

    private final RoomRepository roomRepository;
    private final RoomMemberRepository roomMemberRepository;
    private final RoomVoteRepository roomVoteRepository;
    private final VoteOptionRepository voteOptionRepository;
    private final VoteResultRepository voteResultRepository;
    private final UserRepository userRepository;

    public List<VoteDto.Response> getVotes(String email, Long roomId) {
        roomRepository.findById(roomId)
                .orElseThrow(() -> new CustomException(ErrorCode.ROOM_NOT_FOUND));
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new CustomException(ErrorCode.USER_NOT_FOUND));
        if (!roomMemberRepository.existsByRoomIdAndUserId(roomId, user.getUserId())) {
            throw new CustomException(ErrorCode.NOT_ROOM_MEMBER);
        }
        return roomVoteRepository.findByRoomIdOrderByCreatedAtDesc(roomId).stream()
                .map(v -> toResponse(v, user.getUserId()))
                .toList();
    }

    @Transactional
    public VoteDto.Response createVote(String email, Long roomId, VoteDto.CreateRequest req) {
        roomRepository.findById(roomId)
                .orElseThrow(() -> new CustomException(ErrorCode.ROOM_NOT_FOUND));
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new CustomException(ErrorCode.USER_NOT_FOUND));
        RoomMember member = roomMemberRepository.findByRoomIdAndUserId(roomId, user.getUserId())
                .orElseThrow(() -> new CustomException(ErrorCode.NOT_ROOM_MEMBER));
        if (member.getRole() != RoomRole.HOST) {
            throw new CustomException(ErrorCode.NOT_ROOM_HOST);
        }
        RoomVote vote = roomVoteRepository.save(
                RoomVote.builder()
                        .roomId(roomId)
                        .authorId(user.getUserId())
                        .question(req.getQuestion())
                        .build());
        req.getOptions().forEach(optionText ->
                voteOptionRepository.save(VoteOption.builder()
                        .voteId(vote.getVoteId())
                        .optionText(optionText)
                        .build()));
        return toResponse(vote, user.getUserId());
    }

    @Transactional
    public VoteDto.Response castVote(String email, Long roomId, Long voteId, VoteDto.CastRequest req) {
        roomRepository.findById(roomId)
                .orElseThrow(() -> new CustomException(ErrorCode.ROOM_NOT_FOUND));
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new CustomException(ErrorCode.USER_NOT_FOUND));
        if (!roomMemberRepository.existsByRoomIdAndUserId(roomId, user.getUserId())) {
            throw new CustomException(ErrorCode.NOT_ROOM_MEMBER);
        }
        RoomVote vote = roomVoteRepository.findById(voteId)
                .orElseThrow(() -> new CustomException(ErrorCode.VOTE_NOT_FOUND));
        if (vote.isClosed()) {
            throw new CustomException(ErrorCode.VOTE_CLOSED);
        }
        VoteOption option = voteOptionRepository.findById(req.getOptionId())
                .orElseThrow(() -> new CustomException(ErrorCode.VOTE_OPTION_NOT_FOUND));
        if (!option.getVoteId().equals(voteId)) {
            throw new CustomException(ErrorCode.INVALID_VOTE_OPTION);
        }
        // 이미 투표한 경우 선택지 변경
        voteResultRepository.findByVoteIdAndUserId(voteId, user.getUserId())
                .ifPresentOrElse(
                        existing -> {
                            voteResultRepository.delete(existing);
                            voteResultRepository.flush();
                            voteResultRepository.save(VoteResult.builder()
                                    .voteId(voteId)
                                    .optionId(req.getOptionId())
                                    .userId(user.getUserId())
                                    .build());
                        },
                        () -> voteResultRepository.save(VoteResult.builder()
                                .voteId(voteId)
                                .optionId(req.getOptionId())
                                .userId(user.getUserId())
                                .build())
                );
        return toResponse(vote, user.getUserId());
    }

    @Transactional
    public void closeVote(String email, Long roomId, Long voteId) {
        roomRepository.findById(roomId)
                .orElseThrow(() -> new CustomException(ErrorCode.ROOM_NOT_FOUND));
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new CustomException(ErrorCode.USER_NOT_FOUND));
        RoomMember member = roomMemberRepository.findByRoomIdAndUserId(roomId, user.getUserId())
                .orElseThrow(() -> new CustomException(ErrorCode.NOT_ROOM_MEMBER));
        if (member.getRole() != RoomRole.HOST) {
            throw new CustomException(ErrorCode.NOT_ROOM_HOST);
        }
        RoomVote vote = roomVoteRepository.findById(voteId)
                .orElseThrow(() -> new CustomException(ErrorCode.VOTE_NOT_FOUND));
        vote.close();
    }

    @Transactional
    public void deleteVote(String email, Long roomId, Long voteId) {
        roomRepository.findById(roomId)
                .orElseThrow(() -> new CustomException(ErrorCode.ROOM_NOT_FOUND));
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new CustomException(ErrorCode.USER_NOT_FOUND));
        RoomMember member = roomMemberRepository.findByRoomIdAndUserId(roomId, user.getUserId())
                .orElseThrow(() -> new CustomException(ErrorCode.NOT_ROOM_MEMBER));
        if (member.getRole() != RoomRole.HOST) {
            throw new CustomException(ErrorCode.NOT_ROOM_HOST);
        }
        RoomVote vote = roomVoteRepository.findById(voteId)
                .orElseThrow(() -> new CustomException(ErrorCode.VOTE_NOT_FOUND));
        voteResultRepository.findByVoteId(voteId).forEach(voteResultRepository::delete);
        voteOptionRepository.findByVoteId(voteId).forEach(voteOptionRepository::delete);
        roomVoteRepository.delete(vote);
    }

    private VoteDto.Response toResponse(RoomVote vote, Long currentUserId) {
        List<VoteOption> options = voteOptionRepository.findByVoteId(vote.getVoteId());
        List<VoteDto.OptionResponse> optionResponses = options.stream()
                .map(o -> VoteDto.OptionResponse.builder()
                        .id(o.getOptionId())
                        .label(o.getOptionText())
                        .count((int) voteResultRepository.countByVoteIdAndOptionId(vote.getVoteId(), o.getOptionId()))
                        .build())
                .toList();
        Long myVoteId = voteResultRepository.findByVoteIdAndUserId(vote.getVoteId(), currentUserId)
                .map(VoteResult::getOptionId)
                .orElse(null);
        return VoteDto.Response.builder()
                .id(vote.getVoteId())
                .question(vote.getQuestion())
                .options(optionResponses)
                .myVoteId(myVoteId)
                .closed(vote.isClosed())
                .build();
    }
}
