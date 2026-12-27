package com.linkedin.linkedinclone.repositories;

import com.linkedin.linkedinclone.model.Job;
import com.linkedin.linkedinclone.model.User;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface JobsRepository extends JpaRepository<Job, Long> {

    List<Job> findByUserMadeBy(User userMadeBy);

    List<Job> findByUserMadeByIdOrderByIdDesc(Long userId);

    /** Jobs people can apply to, the latest first. Those from before there was a status are open too. */
    @Query("select j from Job j where j.status is null or j.status in ('', 'ACTIVE') order by j.id desc")
    List<Job> findOpen(Pageable howMany);
}
