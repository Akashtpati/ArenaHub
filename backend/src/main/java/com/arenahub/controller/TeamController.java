package com.arenahub.controller;

import com.arenahub.domain.Team;
import com.arenahub.domain.User;
import com.arenahub.dto.TeamDTO;
import com.arenahub.repository.TeamRepository;
import com.arenahub.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/teams")
public class TeamController {

    @Autowired
    TeamRepository teamRepository;

    @Autowired
    UserRepository userRepository;

    // ── helpers ──────────────────────────────────────────────────────────────

    private TeamDTO toDTO(Team t) {
        TeamDTO.MemberDTO captain = t.getCaptain() == null ? null
                : new TeamDTO.MemberDTO(t.getCaptain().getId(), t.getCaptain().getUsername(),
                        t.getCaptain().getEmail(), t.getCaptain().getRole().name());

        List<TeamDTO.MemberDTO> members = t.getMembers().stream()
                .map(u -> new TeamDTO.MemberDTO(u.getId(), u.getUsername(), u.getEmail(), u.getRole().name()))
                .collect(Collectors.toList());

        return new TeamDTO(t.getId(), t.getName(), captain, members);
    }

    // ── endpoints ────────────────────────────────────────────────────────────

    /** List all teams */
    @GetMapping
    public List<TeamDTO> getAllTeams() {
        return teamRepository.findAll().stream().map(this::toDTO).collect(Collectors.toList());
    }

    /** Get one team */
    @GetMapping("/{id}")
    public ResponseEntity<?> getTeam(@PathVariable Long id) {
        return teamRepository.findById(Objects.requireNonNull(id))
                .map(t -> ResponseEntity.ok(toDTO(t)))
                .orElse(ResponseEntity.notFound().build());
    }

    /** Get the current user's team */
    @GetMapping("/my-team")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> getMyTeam(Authentication auth) {
        User me = userRepository.findByUsername(auth.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));
        if (me.getTeam() == null) {
            return ResponseEntity.ok().body("NO_TEAM");
        }
        return ResponseEntity.ok(toDTO(me.getTeam()));
    }

    /** Create a new team — any logged-in user can create one */
    @PostMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> createTeam(@RequestBody java.util.Map<String, String> body,
            Authentication auth) {
        String name = body.get("name");
        if (name == null || name.isBlank()) {
            return ResponseEntity.badRequest().body("Team name is required.");
        }
        if (teamRepository.findByName(name).isPresent()) {
            return ResponseEntity.badRequest().body("Error: Team name already taken!");
        }

        User captain = userRepository.findByUsername(auth.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (captain.getTeam() != null) {
            return ResponseEntity.badRequest().body("You are already in a team. Leave it first.");
        }

        Team team = new Team();
        team.setName(name);
        team.setCaptain(captain);
        team.setMembers(new HashSet<>());
        team.getMembers().add(captain);
        Team saved = teamRepository.save(team);

        // Assign team to captain
        captain.setTeam(saved);
        userRepository.save(captain);

        return ResponseEntity.ok(toDTO(saved));
    }

    /** Captain invites a player by username */
    @PostMapping("/{id}/invite/{username}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> inviteMember(@PathVariable Long id,
            @PathVariable String username,
            Authentication auth) {
        Team team = teamRepository.findById(Objects.requireNonNull(id))
                .orElseThrow(() -> new RuntimeException("Team not found"));

        // Only captain, manager, or admin can invite
        User requester = userRepository.findByUsername(auth.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));
        boolean isAdmin = requester.getRole().name().equals("ROLE_ADMIN");
        boolean isManager = requester.getRole().name().equals("ROLE_MANAGER");
        boolean isCaptain = team.getCaptain() != null
                && team.getCaptain().getId().equals(requester.getId());

        if (!isCaptain && !isAdmin && !isManager) {
            return ResponseEntity.status(403).body("Only the team captain, manager, or admin can invite members.");
        }

        User invitee = userRepository.findByUsername(username)
                .orElse(null);
        if (invitee == null) {
            return ResponseEntity.badRequest().body("User '" + username + "' not found.");
        }
        if (invitee.getTeam() != null) {
            return ResponseEntity.badRequest().body(username + " is already in a team.");
        }

        team.getMembers().add(invitee);
        teamRepository.save(team);

        invitee.setTeam(team);
        userRepository.save(invitee);

        return ResponseEntity.ok(toDTO(team));
    }

    /**
     * Any authenticated user can join an existing team if they are not the member
     * of another one
     */
    @PostMapping("/{id}/join")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> joinTeam(@PathVariable Long id, Authentication auth) {
        Team team = teamRepository.findById(Objects.requireNonNull(id))
                .orElseThrow(() -> new RuntimeException("Team not found"));

        User me = userRepository.findByUsername(auth.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (me.getTeam() != null) {
            return ResponseEntity.badRequest().body("You are already in a team. Leave it first.");
        }

        team.getMembers().add(me);
        teamRepository.save(team);

        me.setTeam(team);
        userRepository.save(me);

        return ResponseEntity.ok(toDTO(team));
    }

    /** Captain or manager removes a member — Manager cannot remove Captain */
    @DeleteMapping("/{id}/members/{userId}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> removeMember(@PathVariable Long id,
            @PathVariable Long userId,
            Authentication auth) {
        Team team = teamRepository.findById(Objects.requireNonNull(id))
                .orElseThrow(() -> new RuntimeException("Team not found"));

        User requester = userRepository.findByUsername(auth.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));
        boolean isAdmin = requester.getRole().name().equals("ROLE_ADMIN");
        boolean isManager = requester.getRole().name().equals("ROLE_MANAGER");
        boolean isCaptain = team.getCaptain() != null
                && team.getCaptain().getId().equals(requester.getId());

        if (!isCaptain && !isAdmin && !isManager) {
            return ResponseEntity.status(403).body("Only the captain, manager, or admin can remove members.");
        }

        User member = userRepository.findById(Objects.requireNonNull(userId)).orElse(null);
        if (member == null)
            return ResponseEntity.badRequest().body("Member not found.");

        // Manager (but not Admin) cannot remove the Captain
        if (isManager && !isAdmin && team.getCaptain() != null && team.getCaptain().getId().equals(userId)) {
            return ResponseEntity.status(403).body("Managers cannot remove the team captain.");
        }

        // Don't let captain remove themselves (unless Admin is doing it)
        if (!isAdmin && team.getCaptain() != null && team.getCaptain().getId().equals(userId)) {
            return ResponseEntity.badRequest().body("Captain cannot remove themselves. Delete the team instead.");
        }

        team.getMembers().remove(member);
        teamRepository.save(team);
        member.setTeam(null);
        userRepository.save(member);

        return ResponseEntity.ok(toDTO(team));
    }

    /** Captain or admin deletes the whole team */
    @DeleteMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> deleteTeam(@PathVariable Long id, Authentication auth) {
        Team team = teamRepository.findById(Objects.requireNonNull(id))
                .orElseThrow(() -> new RuntimeException("Team not found"));

        User requester = userRepository.findByUsername(auth.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));
        boolean isAdmin = requester.getRole().name().equals("ROLE_ADMIN");
        boolean isCaptain = team.getCaptain() != null
                && team.getCaptain().getId().equals(requester.getId());

        if (!isCaptain && !isAdmin) {
            return ResponseEntity.status(403).body("Only the captain or admin can delete a team.");
        }

        // Unlink all members
        for (User member : team.getMembers()) {
            member.setTeam(null);
            userRepository.save(member);
        }
        teamRepository.delete(team);
        return ResponseEntity.ok("Team deleted successfully.");
    }
}
