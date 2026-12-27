package com.linkedin.linkedinclone.services;

import com.linkedin.linkedinclone.model.Post;
import com.linkedin.linkedinclone.repositories.ConnectionRepository;
import com.linkedin.linkedinclone.repositories.InterestReactionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.HashSet;
import java.util.Set;

/** Who may see what. People read the posts that they or their connections wrote or liked. */
@Component
@RequiredArgsConstructor
public class Audience {

    private final ConnectionRepository connectionRepository;
    private final InterestReactionRepository interestReactionRepository;

    /** The ids of the people someone is connected with. */
    public Set<Long> connectionsOf(Long userId) {
        return new HashSet<>(connectionRepository.findConnectedIds(userId));
    }

    /** The same people and this person too. */
    public Set<Long> circleOf(Long userId) {
        Set<Long> circle = connectionsOf(userId);
        circle.add(userId);
        return circle;
    }

    public boolean mayRead(Long userId, Post post) {
        Set<Long> circle = circleOf(userId);
        return circle.contains(post.getOwner().getId()) || interestReactionRepository.existsByPostIdAndUserMadeByIdIn(post.getId(), circle);
    }
}
