package com.linkedin.linkedinclone.repositories;

import com.linkedin.linkedinclone.model.InterestReaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface InterestReactionRepository extends JpaRepository<InterestReaction, Long> {

    boolean existsByPostIdAndUserMadeByIdIn(Long postId, Collection<Long> userIds);

    List<InterestReaction> findByPostIdAndUserMadeById(Long postId, Long userId);

    /** Post and person, once for each like. */
    @Query("select distinct l.post.id, l.userMadeBy.id from InterestReaction l where l.post.id in :posts")
    List<Object[]> findPairs(@Param("posts") Collection<Long> posts);

    /** Post and how many people like it. */
    @Query("select l.post.id, count(distinct l.userMadeBy.id) from InterestReaction l where l.post.id in :posts group by l.post.id")
    List<Object[]> countByPosts(@Param("posts") Collection<Long> posts);

    /** The likes of these people, the latest first. */
    @Query("select l from InterestReaction l join fetch l.userMadeBy person where l.post.id in :posts and person.id in :people order by l.id desc")
    List<InterestReaction> findByPostsAndPeople(@Param("posts") Collection<Long> posts, @Param("people") Collection<Long> people);

    @Query("select l from InterestReaction l join fetch l.post where l.userMadeBy.id = :userId order by l.id")
    List<InterestReaction> findByPerson(@Param("userId") Long userId);
}
