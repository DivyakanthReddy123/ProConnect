package com.linkedin.linkedinclone.repositories;

import com.linkedin.linkedinclone.model.Comment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface CommentRepository extends JpaRepository<Comment, Long> {

    /** Post and comment, the oldest first. */
    @Query("select c.post.id, c.id from Comment c where c.post.id in :posts order by c.timestamp, c.id")
    List<Object[]> findPairs(@Param("posts") Collection<Long> posts);

    @Query("select c from Comment c join fetch c.userMadeBy where c.id in :ids order by c.timestamp, c.id")
    List<Comment> findWithWriters(@Param("ids") Collection<Long> ids);

    /** Post, person, and how many comments that person wrote there. */
    @Query("select c.post.id, c.userMadeBy.id, count(c) from Comment c where c.post.id in :posts group by c.post.id, c.userMadeBy.id")
    List<Object[]> countByPostsAndPeople(@Param("posts") Collection<Long> posts);

    @Query("select c from Comment c join fetch c.post where c.userMadeBy.id = :userId order by c.id")
    List<Comment> findByWriter(@Param("userId") Long userId);
}
