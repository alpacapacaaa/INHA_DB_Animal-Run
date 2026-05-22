package com.shaperun.domain.room.repository;

import com.shaperun.domain.room.entity.VoteResult;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface VoteResultRepository extends JpaRepository<VoteResult, Long> {

    Optional<VoteResult> findByVoteIdAndUserId(Long voteId, Long userId);

    boolean existsByVoteIdAndUserId(Long voteId, Long userId);

    long countByVoteIdAndOptionId(Long voteId, Long optionId);

    List<VoteResult> findByVoteId(Long voteId);
}
