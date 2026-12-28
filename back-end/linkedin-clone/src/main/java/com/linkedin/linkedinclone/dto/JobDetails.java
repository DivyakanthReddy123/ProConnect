package com.linkedin.linkedinclone.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import jakarta.validation.groups.Default;
import lombok.Data;

/** What a recruiter says about a job. When a job is changed, whatever is left out stays as it was. */
@Data
public class JobDetails {

    /** For a new job, which cannot do without a title and a description. */
    public interface New extends Default {
    }

    private static final String SOMETHING = "(?s).*\\S.*";
    private static final String NO_TITLE = "Please enter the job title";
    private static final String NO_DESCRIPTION = "Please describe the job";
    private static final String TOO_LONG = "Use 255 characters or fewer";

    @NotNull(message = NO_TITLE, groups = New.class)
    @Pattern(regexp = SOMETHING, message = NO_TITLE)
    @Size(max = 255, message = TOO_LONG)
    private String title;

    @NotNull(message = NO_DESCRIPTION, groups = New.class)
    @Pattern(regexp = SOMETHING, message = NO_DESCRIPTION)
    @Size(max = 1500, message = "Please keep the description to 1,500 characters")
    private String description;

    @Size(max = 255, message = TOO_LONG)
    private String companyName;

    @Size(max = 255, message = TOO_LONG)
    private String location;

    @Size(max = 255, message = TOO_LONG)
    private String jobType;

    @Size(max = 255, message = TOO_LONG)
    private String experienceRequired;

    @Size(max = 255, message = TOO_LONG)
    private String salary;

    @Size(max = 1000, message = "Please keep the skills to 1,000 characters")
    private String skillsRequired;

    @Size(max = 255, message = TOO_LONG)
    private String workMode;

    @Min(value = 1, message = "Please enter 1 or more openings")
    private Integer numberOfOpenings;

    @Size(max = 255, message = TOO_LONG)
    private String applicationDeadline;

    @Pattern(regexp = "ACTIVE|CLOSED", message = "A job is either ACTIVE or CLOSED")
    private String status;
}
