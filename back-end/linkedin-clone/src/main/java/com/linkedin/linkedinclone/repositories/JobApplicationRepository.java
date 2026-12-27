package com.linkedin.linkedinclone.repositories;

import com.linkedin.linkedinclone.dto.PersonView;
import com.linkedin.linkedinclone.model.JobApplication;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Set;

public interface JobApplicationRepository extends JpaRepository<JobApplication, JobApplication.Key> {

    /** Job and how many people applied for it. */
    @Query("select a.jobId, count(a.userId) from JobApplication a where a.jobId in :jobs group by a.jobId")
    List<Object[]> countByJobs(@Param("jobs") Collection<Long> jobs);

    /** Which of these jobs someone applied for. */
    @Query("select a.jobId from JobApplication a where a.userId = :userId and a.jobId in :jobs")
    Set<Long> findApplied(@Param("userId") Long userId, @Param("jobs") Collection<Long> jobs);

    /** Job and person. */
    @Query("select a.jobId, a.userId from JobApplication a where a.jobId in :jobs")
    List<Object[]> findPairs(@Param("jobs") Collection<Long> jobs);

    /** Everyone who applied for a job, by name. */
    @Query("select new com.linkedin.linkedinclone.dto.PersonView(u.id, u.name, u.surname, u.city, u.currentJob, u.currentCompany, p.id) "
            + "from JobApplication a, User u left join u.profilePicture p where a.jobId = :jobId and u.id = a.userId order by u.name, u.surname, u.id")
    List<PersonView> findApplicants(@Param("jobId") Long jobId);

    @Modifying
    @Query("delete from JobApplication a where a.jobId = :jobId")
    void deleteByJob(@Param("jobId") Long jobId);
}
