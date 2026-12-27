package com.linkedin.linkedinclone.dto;

import com.linkedin.linkedinclone.model.SkillsAndExperience;
import com.linkedin.linkedinclone.model.User;
import lombok.Getter;

import java.util.List;
import java.util.stream.Collectors;

/** A member's own record, which the site keeps at hand on every page. */
@Getter
public class MeView extends ProfileView {
    /** The people this member asked, and those who asked them, with or without an answer. */
    private final List<LinkView> usersFollowing;
    private final List<LinkView> userFollowedBy;
    private final List<JobSummary> jobsCreated;
    /** The last job this member applied for, and the latest one anyone can apply for. */
    private final JobSummary lastApplication;
    private final JobSummary newestJob;

    public MeView(User user, List<SkillsAndExperience> entries, int connections, List<LinkView> links, List<JobSummary> jobsCreated,
                  JobSummary lastApplication, JobSummary newestJob) {
        super(user, entries, connections, 0);
        this.usersFollowing = links.stream().filter((link) -> link.getUserFollowing().getId().equals(user.getId())).collect(Collectors.toList());
        this.userFollowedBy = links.stream().filter((link) -> link.getUserFollowed().getId().equals(user.getId())).collect(Collectors.toList());
        this.jobsCreated = jobsCreated;
        this.lastApplication = lastApplication;
        this.newestJob = newestJob;
    }
}
