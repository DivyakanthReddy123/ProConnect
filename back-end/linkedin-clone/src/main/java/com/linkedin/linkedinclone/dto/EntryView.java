package com.linkedin.linkedinclone.dto;

import com.linkedin.linkedinclone.enumerations.SkillType;
import com.linkedin.linkedinclone.model.SkillsAndExperience;
import lombok.Value;

/** One line on a profile: a job, a school or a skill. */
@Value
public class EntryView {
    Long id;
    SkillType type;
    String description;
    /** 1 when everyone may see it, 0 when it is private. */
    Integer isPublic;

    public static EntryView of(SkillsAndExperience entry) {
        return new EntryView(entry.getId(), entry.getType(), entry.getDescription(), entry.getIsPublic());
    }
}
