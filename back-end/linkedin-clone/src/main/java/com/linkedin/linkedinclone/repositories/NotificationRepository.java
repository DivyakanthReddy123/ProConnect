package com.linkedin.linkedinclone.repositories;

import com.linkedin.linkedinclone.enumerations.NotificationType;
import com.linkedin.linkedinclone.enumerations.RoleType;
import com.linkedin.linkedinclone.model.Notification;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    /** The latest first. A request that was answered has nothing more to say. */
    @Query("select n from Notification n left join n.connection_request request "
            + "where n.user.id = :userId and (request.id is null or request.isAccepted = false) order by n.id desc")
    List<Notification> findLatest(@Param("userId") Long userId, Pageable howMany);

    @Query("select count(n) from Notification n left join n.connection_request request "
            + "where n.user.id = :userId and n.isShown = false and (request.id is null or request.isAccepted = false)")
    long countUnread(@Param("userId") Long userId);

    /** Tells everyone with this role about a new job, except whoever posted it. */
    @Modifying
    @Query("insert into Notification (isShown, type, user, new_job) select false, :type, u, j from User u join u.roles r, Job j "
            + "where r.name = :role and u.id <> :except and j.id = :jobId")
    void announceJob(@Param("type") NotificationType type, @Param("role") RoleType role, @Param("except") Long except, @Param("jobId") Long jobId);

    @Modifying
    @Query("update Notification n set n.isShown = true where n.user.id = :userId and n.id <= :upTo and n.isShown = false")
    void markSeen(@Param("userId") Long userId, @Param("upTo") Long upTo);

    @Modifying
    @Query("update Notification n set n.isShown = true where n.connection_request.id = :connectionId")
    void markAnswered(@Param("connectionId") Long connectionId);

    @Modifying
    @Query("delete from Notification n where n.new_interest.id = :likeId")
    void deleteAboutLike(@Param("likeId") Long likeId);

    @Modifying
    @Query("delete from Notification n where n.new_job.id = :jobId")
    void deleteAboutJob(@Param("jobId") Long jobId);
}
