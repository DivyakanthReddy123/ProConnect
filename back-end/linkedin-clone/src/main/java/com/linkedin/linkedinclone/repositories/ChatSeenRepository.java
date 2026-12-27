package com.linkedin.linkedinclone.repositories;

import com.linkedin.linkedinclone.model.ChatSeen;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ChatSeenRepository extends JpaRepository<ChatSeen, ChatSeen.Key> {

    List<ChatSeen> findByUserId(Long userId);
}
