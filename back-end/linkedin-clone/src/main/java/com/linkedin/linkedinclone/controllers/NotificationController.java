package com.linkedin.linkedinclone.controllers;

import com.linkedin.linkedinclone.dto.NotificationView;
import com.linkedin.linkedinclone.dto.Seen;
import com.linkedin.linkedinclone.dto.UnreadView;
import com.linkedin.linkedinclone.services.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import javax.validation.Valid;
import java.util.List;

@RestController
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping("/in/{id}/notifications")
    public List<NotificationView> getNotifications(@PathVariable Long id) {
        return notificationService.latest(id);
    }

    @PutMapping("/in/{id}/notifications/seen")
    public void saw(@PathVariable Long id, @Valid @RequestBody Seen seen) {
        notificationService.saw(id, seen.getUpTo());
    }

    /** Light enough to ask for every now and then. */
    @GetMapping("/in/{id}/unread")
    public UnreadView getUnread(@PathVariable Long id) {
        return notificationService.unread(id);
    }
}
