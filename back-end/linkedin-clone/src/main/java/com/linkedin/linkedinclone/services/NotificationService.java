package com.linkedin.linkedinclone.services;

import com.linkedin.linkedinclone.dto.NotificationView;
import com.linkedin.linkedinclone.dto.UnreadView;
import com.linkedin.linkedinclone.repositories.ChatRepository;
import com.linkedin.linkedinclone.repositories.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

/** What happened around someone, and whether they have seen it. */
@Service
@RequiredArgsConstructor
public class NotificationService {

    private static final int MOST = 100;

    private final ChatRepository chatRepository;
    private final NotificationRepository notificationRepository;

    @Transactional(readOnly = true)
    public List<NotificationView> latest(Long userId) {
        return notificationRepository.findLatest(userId, PageRequest.of(0, MOST)).stream().map(NotificationView::of).collect(Collectors.toList());
    }

    @Transactional
    public void saw(Long userId, Long upTo) {
        notificationRepository.markSeen(userId, upTo);
    }

    @Transactional(readOnly = true)
    public UnreadView unread(Long userId) {
        return new UnreadView(chatRepository.countUnread(userId), notificationRepository.countUnread(userId));
    }
}
