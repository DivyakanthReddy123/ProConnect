package com.linkedin.linkedinclone.repositories;

import com.linkedin.linkedinclone.model.Post;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface PostRepository extends JpaRepository<Post, Long> {

    /** What these people wrote or liked, the latest first. */
    @Query("select p from Post p join fetch p.owner writer where writer.id in :people "
            + "or p.id in (select l.post.id from InterestReaction l where l.userMadeBy.id in :people) order by p.timestamp desc, p.id desc")
    List<Post> findFeed(@Param("people") Collection<Long> people, Pageable howMany);

    @Query("select p from Post p where p.owner.id = :userId order by p.id")
    List<Post> findByWriter(@Param("userId") Long userId);
}
