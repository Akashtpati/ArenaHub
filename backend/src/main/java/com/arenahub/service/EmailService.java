package com.arenahub.service;

import com.arenahub.domain.Team;
import com.arenahub.domain.Tournament;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class EmailService {

    @Autowired
    private JavaMailSender mailSender;

    @Async
    public void sendAdminRegistrationAlert(Tournament t, Team team, List<String> adminEmails) {
        if (adminEmails == null || adminEmails.isEmpty()) return;
        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setFrom("noreply@arenahub.com");
            String[] toAddresses = adminEmails.toArray(new String[0]);
            if (toAddresses != null && toAddresses.length > 0) {
                msg.setTo(toAddresses);
            }
            msg.setSubject("🚨 [ArenaHub Admin Alert] New Tournament Registration");
            msg.setText("Action Required or Informational:\n\n" +
                    "Team: " + team.getName() + "\n" +
                    "Captain: " + (team.getCaptain() != null ? team.getCaptain().getUsername() : "N/A") + "\n" +
                    "Tournament: " + t.getName() + " (" + t.getGameTitle() + ")\n\n" +
                    "Please verify the team in the Admin Dashboard if necessary.");
            mailSender.send(msg);
        } catch (Exception e) {
            System.err.println("Failed to send admin email alert: " + e.getMessage());
        }
    }

    @Async
    public void sendPlayerRegistrationConfirmation(Tournament t, Team team, String playerEmail, String playerName) {
        if (playerEmail == null || playerEmail.isBlank()) return;
        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setFrom("noreply@arenahub.com");
            msg.setTo(playerEmail);
            msg.setSubject("✅ Tournament Registration Confirmed: " + t.getName());
            msg.setText("Hello " + playerName + ",\n\n" +
                    "Your captain has successfully registered your team (" + team.getName() + ") for the upcoming tournament:\n\n" +
                    "🏆 Event: " + t.getName() + "\n" +
                    "🎮 Game: " + t.getGameTitle() + "\n" +
                    "📅 Start Date: " + t.getStartDate() + "\n" +
                    "💰 Prize Pool: $" + t.getPrizePool() + "\n\n" +
                    "Best of luck on the battlefield!\n- The ArenaHub Team");
            mailSender.send(msg);
        } catch (Exception e) {
            System.err.println("Failed to send player confirmation email: " + e.getMessage());
        }
    }
}
