package com.arenahub.repository;

import com.arenahub.domain.Team;
import com.arenahub.domain.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface TeamRepository extends JpaRepository<Team, Long> {
    Optional<Team> findByName(String name);
    Optional<Team> findByCaptain(User captain);
}
