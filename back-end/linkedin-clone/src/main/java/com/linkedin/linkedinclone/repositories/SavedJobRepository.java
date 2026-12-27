package com.linkedin.linkedinclone.repositories;

import com.linkedin.linkedinclone.model.SavedJob;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.Set;

public interface SavedJobRepository extends JpaRepository<SavedJob, SavedJob> {

    /** Which of these jobs someone saved. */
    @Query("select s.jobId from SavedJob s where s.userId = :userId and s.jobId in :jobs")
    Set<Long> findSaved(@Param("userId") Long userId, @Param("jobs") Collection<Long> jobs);

    @Modifying
    @Query("delete from SavedJob s where s.jobId = :jobId and s.userId = :userId")
    void deleteOne(@Param("userId") Long userId, @Param("jobId") Long jobId);

    @Modifying
    @Query("delete from SavedJob s where s.jobId = :jobId")
    void deleteByJob(@Param("jobId") Long jobId);
}
