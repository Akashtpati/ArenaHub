package com.arenahub.domain;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "tournaments")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Tournament {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private TournamentFormat format = TournamentFormat.SINGLE_ELIMINATION;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String gameTitle;

    private String description;
    
    private Double prizePool;

    private LocalDateTime registrationDeadline;
    private LocalDateTime startDate;

    @ManyToMany
    @JoinTable(
        name = "tournament_teams",
        joinColumns = @JoinColumn(name = "tournament_id"),
        inverseJoinColumns = @JoinColumn(name = "team_id")
    )
    @Builder.Default
    private Set<Team> participatingTeams = new HashSet<>();
}
