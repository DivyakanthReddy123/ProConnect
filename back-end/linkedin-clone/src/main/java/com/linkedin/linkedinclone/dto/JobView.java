package com.linkedin.linkedinclone.dto;

import com.linkedin.linkedinclone.model.Job;
import lombok.Getter;

import java.util.Date;

/** A job as its reader sees it: how many people applied, but not who. */
@Getter
public class JobView {
    private final Long id;
    private final String title;
    private final String description;
    private final Date timestamp;
    private final String companyName;
    private final String location;
    private final String jobType;
    private final String experienceRequired;
    private final String salary;
    private final String skillsRequired;
    private final String workMode;
    private final Integer numberOfOpenings;
    private final String applicationDeadline;
    private final String status;
    private final PersonView userMadeBy;
    private final long applicants;
    /** Whether the reader is one of them. */
    private final boolean applied;
    private final boolean saved;

    public JobView(Job job, long applicants, boolean applied, boolean saved) {
        this.id = job.getId();
        this.title = job.getTitle();
        this.description = job.getDescription();
        this.timestamp = job.getTimestamp();
        this.companyName = job.getCompanyName();
        this.location = job.getLocation();
        this.jobType = job.getJobType();
        this.experienceRequired = job.getExperienceRequired();
        this.salary = job.getSalary();
        this.skillsRequired = job.getSkillsRequired();
        this.workMode = job.getWorkMode();
        this.numberOfOpenings = job.getNumberOfOpenings();
        this.applicationDeadline = job.getApplicationDeadline();
        this.status = job.getStatus();
        this.userMadeBy = PersonView.of(job.getUserMadeBy());
        this.applicants = applicants;
        this.applied = applied;
        this.saved = saved;
    }
}
