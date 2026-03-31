package com.arenahub.service;

import com.arenahub.domain.Match;
import com.arenahub.domain.Team;
import com.arenahub.domain.Tournament;
import com.arenahub.domain.TournamentFormat;
import com.arenahub.repository.MatchRepository;
import com.arenahub.repository.TeamRepository;
import com.arenahub.repository.TournamentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import org.springframework.lang.NonNull;
import com.arenahub.domain.NotificationType;

@Service
public class MatchService {

    @Autowired
    private MatchRepository matchRepository;

    @Autowired
    private TournamentRepository tournamentRepository;

    @Autowired
    private TeamRepository teamRepository;

    @Autowired
    private NotificationService notificationService;

    @Transactional
    public List<Match> generateSchedule(@NonNull Long tournamentId) {
        Tournament tournament = tournamentRepository.findById(tournamentId)
                .orElseThrow(() -> new RuntimeException("Tournament not found"));

        // Clear existing matches
        List<Match> existing = matchRepository.findByTournamentId(tournamentId);
        if (existing != null) {
            matchRepository.deleteAll(existing);
        }

        List<Team> teams = new ArrayList<>(tournament.getParticipatingTeams());
        if (teams.size() < 2) {
            throw new RuntimeException("Not enough teams (min 2 required).");
        }
        Collections.shuffle(teams);

        TournamentFormat format = tournament.getFormat() != null ? tournament.getFormat() : TournamentFormat.SINGLE_ELIMINATION;

        List<Match> generated;
        switch (format) {
            case ROUND_ROBIN:
                generated = generateRoundRobin(tournament, teams);
                break;
            case DOUBLE_ELIMINATION:
                generated = generateDoubleElimination(tournament, teams);
                break;
            case SINGLE_ELIMINATION:
            default:
                generated = generateSingleElimination(tournament, teams);
                break;
        }

        notificationService.notifyTournamentParticipants(tournament, "The schedule for " + tournament.getName() + " has been generated and released!", NotificationType.MATCH_SCHEDULED);

        return generated;
    }

    private List<Match> generateSingleElimination(Tournament tournament, List<Team> teams) {
        List<Match> generated = new ArrayList<>();
        LocalDateTime currentTime = tournament.getStartDate() != null ? tournament.getStartDate() : LocalDateTime.now();

        int n = teams.size();
        int nextPow2 = 1;
        while (nextPow2 < n) nextPow2 *= 2;

        int numRounds = (int) (Math.log(nextPow2) / Math.log(2));

        // 1. Generate ALL rounds as placeholders
        Map<String, Match> matchMap = new HashMap<>(); // key: "round_matchNum"
        
        int currentRoundMatches = nextPow2 / 2;
        for (int r = 1; r <= numRounds; r++) {
            for (int m = 1; m <= currentRoundMatches; m++) {
                Match match = Match.builder()
                        .tournament(tournament)
                        .roundNumber(r)
                        .matchNumber(m)
                        .bracketType("WINNER")
                        .status("SCHEDULED")
                        .scheduledTime(currentTime.plusDays(r - 1))
                        .build();
                match = matchRepository.save(Objects.requireNonNull(match));
                matchMap.put(r + "_" + m, match);
                generated.add(match);
            }
            currentRoundMatches /= 2;
        }

        // 2. Assign teams to Round 1 (considering byes)
        int byes = nextPow2 - n;
        int round1MatchesCount = nextPow2 / 2;
        
        int teamIdx = 0;
        for (int m = 1; m <= round1MatchesCount; m++) {
            Match match = matchMap.get("1_" + m);
            
            // Assign Team 1
            match.setTeam1(teams.get(teamIdx++));
            
            // Assign Team 2 if not a bye
            if (teamIdx < teams.size() && (m > byes / 2)) {
                 match.setTeam2(teams.get(teamIdx++));
            } else if (byes > 0 && teamIdx < teams.size()) {
                // If this is a bye match, Team 1 advances automatically (handled in reporting or here)
                // For simplicity, we just leave Team 2 null.
            }
            
            matchRepository.save(match);
        }

        return generated;
    }

    private List<Match> generateDoubleElimination(Tournament tournament, List<Team> teams) {
        // Simple start: Winners bracket same as Single Elim
        return generateSingleElimination(tournament, teams);
    }

    private List<Match> generateRoundRobin(Tournament tournament, List<Team> teams) {
        List<Match> generated = new ArrayList<>();
        LocalDateTime currentTime = tournament.getStartDate() != null ? tournament.getStartDate() : LocalDateTime.now();
        
        int numTeams = teams.size();
        if (numTeams % 2 != 0) {
            teams.add(null);
            numTeams++;
        }

        int numRounds = numTeams - 1;
        int matchesPerRound = numTeams / 2;

        for (int round = 0; round < numRounds; round++) {
            for (int i = 0; i < matchesPerRound; i++) {
                Team t1 = teams.get(i);
                Team t2 = teams.get(numTeams - 1 - i);

                if (t1 != null && t2 != null) {
                    Match m = Match.builder()
                            .tournament(tournament)
                            .team1(t1)
                            .team2(t2)
                            .roundNumber(round + 1)
                            .matchNumber(i + 1)
                            .bracketType("GROUP")
                            .status("SCHEDULED")
                            .scheduledTime(currentTime)
                            .build();
                    generated.add(matchRepository.save(Objects.requireNonNull(m)));
                }
            }
            Team last = teams.remove(numTeams - 1);
            teams.add(1, last);
            currentTime = currentTime.plusDays(1);
        }

        return generated;
    }

    @Transactional
    public Match reportMatchResult(@NonNull Long matchId, @NonNull Long winnerId) {
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new RuntimeException("Match not found"));

        if ("COMPLETED".equals(match.getStatus())) {
            throw new RuntimeException("Match already completed.");
        }

        Team winner = teamRepository.findById(winnerId)
                .orElseThrow(() -> new RuntimeException("Winner team not found"));

        if (match.getTeam1() == null || match.getTeam2() == null) {
            throw new RuntimeException("Match teams are not fully assigned.");
        }

        if (!winnerId.equals(match.getTeam1().getId()) && !winnerId.equals(match.getTeam2().getId())) {
            throw new RuntimeException("Winner must be one of the participating teams.");
        }

        match.setWinner(winner);
        match.setStatus("COMPLETED");
        matchRepository.save(match);

        // ADVANCEMENT LOGIC
        Tournament tournament = match.getTournament();
        if (tournament.getFormat() == TournamentFormat.SINGLE_ELIMINATION || 
            tournament.getFormat() == TournamentFormat.DOUBLE_ELIMINATION) {
            
            int nextRoundNum = match.getRoundNumber() + 1;
            int nextMatchNum = (match.getMatchNumber() + 1) / 2;

            Optional<Match> nextMatchOpt = matchRepository.findByTournamentIdAndRoundNumberAndMatchNumber(
                    tournament.getId(), nextRoundNum, nextMatchNum);

            if (nextMatchOpt.isPresent()) {
                Match nextMatch = nextMatchOpt.get();
                if (match.getMatchNumber() % 2 != 0) {
                    nextMatch.setTeam1(winner);
                } else {
                    nextMatch.setTeam2(winner);
                }
                matchRepository.save(nextMatch);
            }
        }

        notificationService.notifyTeam(match.getTeam1(), "Match result verified in " + tournament.getName() + ": " + winner.getName() + " claimed victory.", NotificationType.MATCH_RESULT, match.getId());
        notificationService.notifyTeam(match.getTeam2(), "Match result verified in " + tournament.getName() + ": " + winner.getName() + " claimed victory.", NotificationType.MATCH_RESULT, match.getId());

        return match;
    }
}
