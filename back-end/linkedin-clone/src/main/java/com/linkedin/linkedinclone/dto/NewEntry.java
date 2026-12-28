package com.linkedin.linkedinclone.dto;

import com.linkedin.linkedinclone.enumerations.SkillType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

/** A job, a school or a skill to put on a profile. */
@Data
public class NewEntry {

    @NotNull(message = "Say whether this is a job, a school or a skill")
    private SkillType type;

    @NotBlank(message = "Write something first")
    @Size(max = 255, message = "Use 255 characters or fewer")
    private String description;

    /** 1 when everyone may see it, 0 when it is private. */
    @NotNull(message = "Choose who can see this")
    @Min(value = 0, message = "Choose who can see this")
    @Max(value = 1, message = "Choose who can see this")
    private Integer isPublic;
}
