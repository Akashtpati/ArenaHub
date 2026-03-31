package com.arenahub.service;

import com.arenahub.domain.*;
import com.arenahub.repository.NotificationRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;

@Service
public class NotificationService {

    @Autowired
    private NotificationRepository notificationRepository;

    @Transactional
    public void createNotification(User user, String message, NotificationType type, Long relatedEntityId) {
        if (user == null) return;
        Notification notification = Notification.builder()
                .user(user)
                .message(message)
                .type(type)
                .relatedEntityId(relatedEntityId)
                .isRead(false)
                .build();
        notificationRepository.save(Objects.requireNonNull(notification));
    }

    @Transactional
    public void notifyTeam(Team team, String message, NotificationType type, Long relatedEntityId) {
        if (team == null || team.getMembers() == null) return;
        for (User member : team.getMembers()) {
            createNotification(member, message, type, relatedEntityId);
        }
    }

    @Transactional
    public void notifyTournamentParticipants(Tournament tournament, String message, NotificationType type) {
        if (tournament == null || tournament.getParticipatingTeams() == null) return;
        for (Team team : tournament.getParticipatingTeams()) {
            notifyTeam(team, message, type, tournament.getId());
        }
    }

    @Transactional
    public void markAsRead(Long notificationId, Long userId) {
        Notification notification = notificationRepository.findById(Objects.requireNonNull(notificationId)).orElse(null);
        if (notification != null && notification.getUser().getId().equals(userId)) {
            notification.setRead(true);
            notificationRepository.save(notification);
        }
    }

    @Transactional
    public void markAllAsRead(Long userId) {
        List<Notification> unread = notificationRepository.findByUserIdAndIsReadFalseOrderByCreatedAtDesc(userId);
        for(Notification n : unread) {
            n.setRead(true);
            notificationRepository.save(n);
        }
    }
}
