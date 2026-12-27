package com.linkedin.linkedinclone.repositories;

import com.linkedin.linkedinclone.model.Picture;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface PictureRepository extends JpaRepository<Picture, Long> {

    /** Post and photo, in the order they were added. */
    @Query("select p.post.id, p.id from Picture p where p.post.id in :posts order by p.id")
    List<Object[]> findPairs(@Param("posts") Collection<Long> posts);
}
