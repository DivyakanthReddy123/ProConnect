package com.linkedin.linkedinclone.repositories;

import com.linkedin.linkedinclone.model.Connection;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ConnectionRepository extends JpaRepository<Connection, Long> {

    /** The people someone is connected with, whoever asked first. */
    @Query("select case when c.userFollowing.id = :id then c.userFollowed.id else c.userFollowing.id end from Connection c "
            + "where c.isAccepted = true and (c.userFollowing.id = :id or c.userFollowed.id = :id)")
    List<Long> findConnectedIds(@Param("id") Long id);

    /** Someone's connections and requests, sent and received. */
    @Query("select c from Connection c join fetch c.userFollowing asker join fetch c.userFollowed asked "
            + "where asker.id = :id or asked.id = :id order by c.id")
    List<Connection> findAllOf(@Param("id") Long id);

    @Query("select c from Connection c where (c.userFollowing.id = :one and c.userFollowed.id = :other) "
            + "or (c.userFollowing.id = :other and c.userFollowed.id = :one) order by c.id")
    List<Connection> findBetween(@Param("one") Long one, @Param("other") Long other);

    /** A request that nobody else can answer until this transaction is over. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from Connection c where c.id = :id")
    Optional<Connection> findToAnswer(@Param("id") Long id);

    /** Who the given people are connected with, as pairs of ids. */
    @Query("select c.userFollowing.id, c.userFollowed.id from Connection c "
            + "where c.isAccepted = true and (c.userFollowing.id in :ids or c.userFollowed.id in :ids)")
    List<Object[]> findPairsAround(@Param("ids") Collection<Long> ids);
}
