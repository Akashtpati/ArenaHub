package com.arenahub.dto;

import com.arenahub.domain.TournamentFormat;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class TournamentDTO {
    private Long id;
    private String name;
    private String gameTitle;
    private String description;
    private Double prizePool;
    private LocalDateTime registrationDeadline;
    private LocalDateTime startDate;
    private TournamentFormat format;
    private Integer participantCount;
    private List<Long> participatingTeamIds;
    private List<String> participatingTeamNames;
}
