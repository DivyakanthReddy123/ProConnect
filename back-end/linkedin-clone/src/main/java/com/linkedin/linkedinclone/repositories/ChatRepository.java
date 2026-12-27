package com.linkedin.linkedinclone.repositories;

import com.linkedin.linkedinclone.model.Chat;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ChatRepository extends JpaRepository<Chat, Long> {

    List<Chat> findByUsersId(Long userId);

    /** A conversation, for someone who takes part in it. */
    Optional<Chat> findByIdAndUsersId(Long id, Long userId);

    @Query("select count(c) from Chat c join c.users one join c.users other where one.id = :one and other.id = :other")
    long countBetween(@Param("one") Long one, @Param("other") Long other);

    /** Conversations where the last word is from the other person and has not been seen yet. */
    @Query("select count(m) from Message m left join ChatSeen s on s.chatId = m.chat.id and s.userId = :userId "
            + "where m.userMadeBy.id <> :userId and m.id > coalesce(s.messageId, 0) "
            + "and m.id = (select max(last.id) from Message last where last.chat.id = m.chat.id) "
            + "and m.chat.id in (select c.id from Chat c join c.users u where u.id = :userId)")
    long countUnread(@Param("userId") Long userId);
}
