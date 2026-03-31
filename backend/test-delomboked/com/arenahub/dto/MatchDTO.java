package com.arenahub.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MatchDTO {
    private Long id;
    private Long tournamentId;
    private Long team1Id;
    private String team1Name;
    private Long team2Id;
    private String team2Name;
    private LocalDateTime scheduledTime;
    private String status;
    private Integer roundNumber;
    private String bracketType;
    private Integer matchNumber;
    private String winnerName;
}
