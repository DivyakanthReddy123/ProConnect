package com.linkedin.linkedinclone.dto;

import com.linkedin.linkedinclone.enumerations.SkillType;
import com.linkedin.linkedinclone.model.SkillsAndExperience;
import com.linkedin.linkedinclone.model.User;
import lombok.Getter;

import java.util.List;
import java.util.stream.Collectors;

/** Someone's profile, with only the entries its reader may see. */
@Getter
public class ProfileView extends AccountView {
    private final String website;
    private final String github;
    private final String twitter;
    private final List<EntryView> workExperience;
    private final List<EntryView> education;
    private final List<EntryView> skills;
    private final int connections;
    /** How many of those the reader is connected with too. */
    private final int shared;

    public ProfileView(User user, List<SkillsAndExperience> entries, int connections, int shared) {
        super(user);
        this.website = user.getWebsite();
        this.github = user.getGithub();
        this.twitter = user.getTwitter();
        this.workExperience = only(SkillType.EXPERIENCE, entries);
        this.education = only(SkillType.EDUCATION, entries);
        this.skills = only(SkillType.SKILL, entries);
        this.connections = connections;
        this.shared = shared;
    }

    private static List<EntryView> only(SkillType type, List<SkillsAndExperience> entries) {
        return entries.stream().filter((entry) -> entry.getType() == type).map(EntryView::of).collect(Collectors.toList());
    }
}
