package com.arenahub.repository;

import com.arenahub.domain.Match;
import com.arenahub.domain.Tournament;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface MatchRepository extends JpaRepository<Match, Long> {
    List<Match> findByTournament(Tournament tournament);
    List<Match> findByTournamentId(Long tournamentId);
    java.util.Optional<Match> findByTournamentIdAndRoundNumberAndMatchNumber(Long tournamentId, Integer roundNumber, Integer matchNumber);
}
