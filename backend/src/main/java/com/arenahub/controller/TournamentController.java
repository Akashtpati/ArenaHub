package com.arenahub.controller;

import com.arenahub.domain.Team;
import com.arenahub.domain.Tournament;
import com.arenahub.domain.User;
import com.arenahub.dto.TournamentDTO;
import com.arenahub.repository.TeamRepository;
import com.arenahub.repository.TournamentRepository;
import com.arenahub.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Collectors;
import org.springframework.lang.NonNull;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/tournaments")
public class TournamentController {

    @Autowired
    TournamentRepository tournamentRepository;

    @Autowired
    UserRepository userRepository;

    @Autowired
    TeamRepository teamRepository;

    @Autowired
    private com.arenahub.service.NotificationService notificationService;

    @Autowired
    private com.arenahub.service.EmailService emailService;

    private TournamentDTO toDTO(Tournament t) {
        List<Long> teamIds = Collections.emptyList();
        List<String> teamNames = Collections.emptyList();

        if (t.getParticipatingTeams() != null) {
            teamIds = t.getParticipatingTeams().stream().map(Team::getId).collect(Collectors.toList());
            teamNames = t.getParticipatingTeams().stream().map(Team::getName).collect(Collectors.toList());
        }

        return new TournamentDTO(
            t.getId(),
            t.getName(),
            t.getGameTitle(),
            t.getDescription(),
            t.getPrizePool(),
            t.getRegistrationDeadline(),
            t.getStartDate(),
            t.getFormat(),
            teamIds.size(),
            teamIds,
            teamNames
        );
    }

    /** List all tournaments — Open to everyone */
    @GetMapping
    @Transactional(readOnly = true)
    public List<TournamentDTO> getAllTournaments() {
        return tournamentRepository.findAll().stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    /** Create a tournament — Admin only */
    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> createTournament(@RequestBody Tournament tournament) {
        if (tournament.getName() == null || tournament.getName().isBlank()) {
            return ResponseEntity.badRequest().body("Tournament name is required.");
        }
        if (tournamentRepository.findByName(tournament.getName()).isPresent()) {
            return ResponseEntity.badRequest().body("Tournament name already exists.");
        }
        
        if (tournament.getStartDate() == null) {
            tournament.setStartDate(LocalDateTime.now().plusDays(7));
        }
        if (tournament.getRegistrationDeadline() == null) {
            tournament.setRegistrationDeadline(LocalDateTime.now().plusDays(5));
        }
        if (tournament.getFormat() == null) {
            tournament.setFormat(com.arenahub.domain.TournamentFormat.SINGLE_ELIMINATION);
        }

        Tournament saved = tournamentRepository.save(tournament);
        return ResponseEntity.ok(toDTO(saved));
    }

    /** Register team for tournament — Team Leader only */
    @PostMapping("/{id}/register")
    @PreAuthorize("hasRole('PLAYER') or hasRole('MANAGER')")
    @jakarta.transaction.Transactional
    public ResponseEntity<?> registerTeam(@NonNull @PathVariable Long id) {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            String username = auth.getName();
            
            Optional<User> userOpt = userRepository.findByUsername(username);
            if (userOpt.isEmpty()) return ResponseEntity.status(401).body("User not found.");
            User user = userOpt.get();

            // 1. Check if tournament exists
            Optional<Tournament> tournamentOpt = tournamentRepository.findById(Objects.requireNonNull(id));
            if (tournamentOpt.isEmpty()) return ResponseEntity.status(404).body("Tournament not found.");
            Tournament tournament = tournamentOpt.get();

            // 1.1 Check Registration Deadline
            if (tournament.getRegistrationDeadline() != null && LocalDateTime.now().isAfter(tournament.getRegistrationDeadline())) {
                return ResponseEntity.badRequest().body("Registration for this tournament has closed.");
            }

            // 2. Check if user is a Captain
            Optional<Team> teamOpt = teamRepository.findByCaptain(user);
            if (teamOpt.isEmpty()) {
                return ResponseEntity.badRequest().body("Only Team Leaders (Captains) can register for tournaments.");
            }
            Team team = teamOpt.get();

            // 3. Check if team is already registered
            if (tournament.getParticipatingTeams() != null && tournament.getParticipatingTeams().contains(team)) {
                return ResponseEntity.badRequest().body("Your team is already registered for this tournament.");
            }

            // 4. Register
            tournament.getParticipatingTeams().add(team);
            tournamentRepository.save(tournament);

            // 5. Send Email Notifications
            List<String> adminEmails = userRepository.findAll().stream()
                    .filter(u -> u.getRole() == com.arenahub.domain.Role.ROLE_ADMIN)
                    .map(User::getEmail)
                    .filter(email -> email != null && !email.isBlank())
                    .collect(Collectors.toList());
            emailService.sendAdminRegistrationAlert(tournament, team, adminEmails);

            for (User member : team.getMembers()) {
                if (member.getEmail() != null && !member.getEmail().isBlank()) {
                    emailService.sendPlayerRegistrationConfirmation(tournament, team, member.getEmail(), member.getUsername());
                }
            }

            return ResponseEntity.ok(toDTO(tournament));
        } catch (Exception e) {
            e.printStackTrace(); // Print full stack to console for debugging
            return ResponseEntity.internalServerError().body("Registration failed: " + e.getMessage());
        }
    }

    /** Send an announcement to all participants — Admin/Manager only */
    @PostMapping("/{id}/announcements")
    @PreAuthorize("hasRole('ADMIN') or hasRole('MANAGER')")
    @Transactional
    public ResponseEntity<?> sendAnnouncement(@org.springframework.lang.NonNull @PathVariable Long id, @RequestBody java.util.Map<String, String> payload) {
        String message = payload.get("message");
        if (message == null || message.isBlank()) {
            return ResponseEntity.badRequest().body("Message is required.");
        }
        
        Optional<Tournament> tournamentOpt = tournamentRepository.findById(Objects.requireNonNull(id));
        if (tournamentOpt.isEmpty()) return ResponseEntity.notFound().build();
        
        notificationService.notifyTournamentParticipants(tournamentOpt.get(), message, com.arenahub.domain.NotificationType.ANNOUNCEMENT);
        
        return ResponseEntity.ok("Announcement sent successfully.");
    }
}
