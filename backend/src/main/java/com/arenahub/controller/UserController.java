package com.arenahub.controller;

import com.arenahub.domain.Role;
import com.arenahub.dto.UserDTO;
import com.arenahub.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/users")
public class UserController {

    @Autowired
    private UserRepository userRepository;

    @GetMapping("/players")
    @PreAuthorize("hasRole('PLAYER') or hasRole('MANAGER') or hasRole('ADMIN')")
    public List<UserDTO> getPlayers() {
        return userRepository.findByRole(Role.ROLE_PLAYER).stream()
                .map(u -> new UserDTO(u.getId(), u.getUsername(), u.getEmail(), u.getRole().name()))
                .collect(Collectors.toList());
    }

    @GetMapping("/managers")
    @PreAuthorize("hasRole('MANAGER') or hasRole('ADMIN')")
    public List<UserDTO> getManagers() {
        return userRepository.findByRole(Role.ROLE_MANAGER).stream()
                .map(u -> new UserDTO(u.getId(), u.getUsername(), u.getEmail(), u.getRole().name()))
                .collect(Collectors.toList());
    }

    @GetMapping("/admins")
    @PreAuthorize("hasRole('ADMIN')")
    public List<UserDTO> getAdmins() {
        return userRepository.findByRole(Role.ROLE_ADMIN).stream()
                .map(u -> new UserDTO(u.getId(), u.getUsername(), u.getEmail(), u.getRole().name()))
                .collect(Collectors.toList());
    }

    @GetMapping("/all")
    @PreAuthorize("hasRole('ADMIN')")
    public List<UserDTO> getAllUsers() {
        return userRepository.findAll().stream()
                .map(u -> new UserDTO(u.getId(), u.getUsername(), u.getEmail(), u.getRole().name()))
                .collect(Collectors.toList());
    }
}
