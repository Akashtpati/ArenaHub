package com.arenahub.controller;

import com.arenahub.domain.Match;
import com.arenahub.dto.MatchDTO;
import com.arenahub.repository.MatchRepository;
import com.arenahub.service.MatchService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;
import org.springframework.lang.NonNull;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/tournaments")
public class MatchController {

    @Autowired
    private MatchService matchService;

    @Autowired
    private MatchRepository matchRepository;

    private MatchDTO toDTO(Match m) {
        return new MatchDTO(
            m.getId(),
            m.getTournament().getId(),
            m.getTeam1() != null ? m.getTeam1().getId() : null,
            m.getTeam1() != null ? m.getTeam1().getName() : "BYE",
            m.getTeam2() != null ? m.getTeam2().getId() : null,
            m.getTeam2() != null ? m.getTeam2().getName() : "BYE",
            m.getScheduledTime(),
            m.getStatus(),
            m.getRoundNumber(),
            m.getBracketType(),
            m.getMatchNumber(),
            m.getWinner() != null ? m.getWinner().getName() : null
        );
    }

    /** Fetch all matches for a tournament — Public access */
    @GetMapping("/{id}/matches")
    @Transactional(readOnly = true)
    public List<MatchDTO> getTournamentMatches(@PathVariable Long id) {
        return matchRepository.findByTournamentId(id).stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    /** Generate bracket matches — Admin only */
    @PostMapping("/{id}/matches/generate")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> generateSchedule(@NonNull @PathVariable Long id) {
        try {
            List<Match> matches = matchService.generateSchedule(id);
            return ResponseEntity.ok(matches.stream().map(this::toDTO).collect(Collectors.toList()));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Error generating schedule: " + e.getMessage());
        }
    }

    /** Report match result — Admin only */
    @PostMapping("/{id}/matches/{matchId}/result")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<?> reportResult(@NonNull @PathVariable Long id, @NonNull @PathVariable Long matchId, @RequestBody java.util.Map<String, Long> payload) {
        System.out.println("DEBUG: Entered reportResult controller for matchId: " + matchId);
        try {
            Long winnerId = payload.get("winnerId");
            if (winnerId == null) return ResponseEntity.badRequest().body("winnerId is required.");
            
            Match match = matchService.reportMatchResult(matchId, Objects.requireNonNull(winnerId));
            return ResponseEntity.ok(toDTO(match));
        } catch (Exception e) {
            System.err.println("DEBUG: Error in reportResult: " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.badRequest().body("Error reporting result: " + e.getMessage());
        }
    }
}
