package com.linkedin.linkedinclone.services;

import com.linkedin.linkedinclone.delivery.Letter;
import com.linkedin.linkedinclone.dto.LinkView;
import com.linkedin.linkedinclone.enumerations.NotificationType;
import com.linkedin.linkedinclone.exceptions.ApiException;
import com.linkedin.linkedinclone.model.Chat;
import com.linkedin.linkedinclone.model.Connection;
import com.linkedin.linkedinclone.model.Notification;
import com.linkedin.linkedinclone.model.User;
import com.linkedin.linkedinclone.repositories.ChatRepository;
import com.linkedin.linkedinclone.repositories.ConnectionRepository;
import com.linkedin.linkedinclone.repositories.NotificationRepository;
import com.linkedin.linkedinclone.repositories.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;

/** Asking someone to connect, and saying yes. */
@Service
@RequiredArgsConstructor
public class ConnectionService {

    private final ChatRepository chatRepository;
    private final ConnectionRepository connectionRepository;
    private final ApplicationEventPublisher events;
    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    /** Whether one of the two asked the other and still waits for an answer. */
    @Transactional(readOnly = true)
    public boolean isAsked(Long userId, Long otherId) {
        return connectionRepository.findBetween(userId, otherId).stream().anyMatch((link) -> !link.getIsAccepted());
    }

    /** Asking twice changes nothing, and asking someone who asked first is a yes. */
    @Transactional
    public LinkView ask(Long userId, Long otherId) {
        if (userId.equals(otherId)) {
            throw ApiException.badRequest("You can’t connect with yourself");
        }
        User other = userRepository.findById(otherId).orElseThrow(() -> ApiException.notFound("This person"));
        List<Connection> links = connectionRepository.findBetween(userId, otherId);
        for (Connection link : links) {
            if (link.getIsAccepted()) {
                return LinkView.of(link);
            }
        }
        for (Connection link : links) {
            if (link.getUserFollowed().getId().equals(userId)) {
                return accept(userId, link.getId());
            }
        }
        if (!links.isEmpty()) {
            return LinkView.of(links.get(0));
        }
        User user = userRepository.getById(userId);
        Connection request = connectionRepository.save(new Connection(user, other));
        notificationRepository.save(new Notification(NotificationType.CONNECTION_REQUEST, other, request));
        events.publishEvent(Letter.aboutRequest(user, other));
        return LinkView.of(request);
    }

    /** Only the person who was asked can say yes. From then on the two can write to each other. */
    @Transactional
    public LinkView accept(Long userId, Long connectionId) {
        Connection request = connectionRepository.findById(connectionId)
                .filter((found) -> found.getUserFollowed().getId().equals(userId))
                .orElseThrow(() -> ApiException.notFound("This request"));
        User asker = request.getUserFollowing();
        for (Connection link : connectionRepository.findBetween(userId, asker.getId())) {
            link.setIsAccepted(true);
            notificationRepository.markAnswered(link.getId());
        }
        if (chatRepository.countBetween(userId, asker.getId()) == 0) {
            Chat chat = new Chat();
            chat.setTimestamp(new Timestamp(System.currentTimeMillis()));
            chat.setUsers(new HashSet<>(Arrays.asList(asker, request.getUserFollowed())));
            chatRepository.save(chat);
        }
        return LinkView.of(request);
    }
}
