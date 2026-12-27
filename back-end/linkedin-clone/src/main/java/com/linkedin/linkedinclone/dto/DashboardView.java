package com.linkedin.linkedinclone.dto;

import lombok.Value;

import java.util.List;

/** How the jobs of a recruiter are doing. */
@Value
public class DashboardView {
    int totalJobsPosted;
    long totalActiveJobs;
    long totalApplicants;
    /** The latest first. */
    List<JobView> recentJobs;
}
