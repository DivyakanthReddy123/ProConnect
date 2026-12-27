package com.linkedin.linkedinclone.repositories;

import com.linkedin.linkedinclone.model.ChatSeen;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

public interface ChatSeenRepository extends JpaRepository<ChatSeen, ChatSeen.Key> {

    List<ChatSeen> findByUserId(Long userId);

    /** As if everyone had just looked at all their conversations. Only for a table that is empty. */
    @Modifying
    @Transactional
    @Query("insert into ChatSeen (chatId, userId, messageId) "
            + "select c.id, u.id, max(m.id) from Message m join m.chat c join c.users u group by c.id, u.id")
    void markEverythingSeen();
}
