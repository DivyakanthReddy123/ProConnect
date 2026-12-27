package com.linkedin.linkedinclone.dto;

import com.linkedin.linkedinclone.model.Job;
import lombok.Value;

/** A job in one line. */
@Value
public class JobSummary {
    Long id;
    String title;
    String companyName;
    String status;

    public static JobSummary of(Job job) {
        String company = job.getCompanyName();
        if ((company == null || company.trim().isEmpty()) && job.getUserMadeBy() != null) {
            company = job.getUserMadeBy().getCurrentCompany();
        }
        return new JobSummary(job.getId(), job.getTitle(), company, job.getStatus());
    }
}
