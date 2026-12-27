package com.linkedin.linkedinclone.services;

import com.linkedin.linkedinclone.model.Post;
import com.linkedin.linkedinclone.repositories.ConnectionRepository;
import com.linkedin.linkedinclone.repositories.InterestReactionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.HashSet;
import java.util.Set;

/** Who may see what. People read their own posts, those of their connections and those their connections liked. */
@Component
@RequiredArgsConstructor
public class Audience {

    private final ConnectionRepository connectionRepository;
    private final InterestReactionRepository interestReactionRepository;

    /** The ids of the people someone is connected with. */
    public Set<Long> connectionsOf(Long userId) {
        return new HashSet<>(connectionRepository.findConnectedIds(userId));
    }

    public boolean mayRead(Long userId, Post post) {
        Long owner = post.getOwner().getId();
        if (owner.equals(userId)) {
            return true;
        }
        Set<Long> connections = connectionsOf(userId);
        return connections.contains(owner)
                || (!connections.isEmpty() && interestReactionRepository.existsByPostIdAndUserMadeByIdIn(post.getId(), connections));
    }
}
