package com.linkedin.linkedinclone.repositories;

import com.linkedin.linkedinclone.model.Connection;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ConnectionRepository extends JpaRepository<Connection, Long> {

    /** The people someone is connected with, whoever asked first. */
    @Query("select case when c.userFollowing.id = :id then c.userFollowed.id else c.userFollowing.id end from Connection c "
            + "where c.isAccepted = true and (c.userFollowing.id = :id or c.userFollowed.id = :id)")
    List<Long> findConnectedIds(@Param("id") Long id);
}
