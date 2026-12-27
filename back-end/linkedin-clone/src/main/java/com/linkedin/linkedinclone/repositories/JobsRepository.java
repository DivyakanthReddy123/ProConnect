package com.linkedin.linkedinclone.repositories;

import com.linkedin.linkedinclone.model.Job;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface JobsRepository extends JpaRepository<Job, Long> {

    /** Jobs from before there was a status are open too. */
    String OPEN = "(j.status is null or j.status in ('', 'ACTIVE'))";
    String LATEST_FIRST = " order by j.timestamp desc, j.id desc";

    /** The jobs people can apply to. */
    @Query("select j from Job j left join fetch j.userMadeBy where " + OPEN + LATEST_FIRST)
    List<Job> findOpen(Pageable howMany);

    /** The same jobs, and those someone posted or applied for that are closed by now. */
    @Query("select j from Job j left join fetch j.userMadeBy poster where " + OPEN + " or poster.id = :userId "
            + "or j.id in (select a.jobId from JobApplication a where a.userId = :userId)" + LATEST_FIRST)
    List<Job> findInReach(@Param("userId") Long userId, Pageable howMany);

    /** Everything a recruiter posted. */
    @Query("select j from Job j where j.userMadeBy.id = :userId" + LATEST_FIRST)
    List<Job> findPostedBy(@Param("userId") Long userId);
}
