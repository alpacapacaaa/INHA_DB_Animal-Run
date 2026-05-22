package com.shaperun.domain.room.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Getter
@NoArgsConstructor
@Table(name = "vote_option")
public class VoteOption {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "option_id")
    private Long optionId;

    @Column(name = "vote_id", nullable = false)
    private Long voteId;

    @Column(name = "option_text", length = 100, nullable = false)
    private String optionText;

    @Builder
    public VoteOption(Long voteId, String optionText) {
        this.voteId = voteId;
        this.optionText = optionText;
    }
}
