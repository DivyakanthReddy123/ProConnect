package com.linkedin.linkedinclone.model;

import com.linkedin.linkedinclone.enumerations.SkillType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** One line on a profile: a job, a school or a skill. Which one decides in which of the three columns its owner is. */
@Entity
@Getter
@Setter
@NoArgsConstructor
public class SkillsAndExperience {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated
    @Column(name = "type")
    private SkillType type;

    @Column(name = "description")
    private String description;

    /** 1 when everyone may see it, 0 when it is private. */
    @Column(name = "isPublic")
    private Integer isPublic;

    @ManyToOne(fetch = FetchType.LAZY)
    private User userExp;

    @ManyToOne(fetch = FetchType.LAZY)
    private User userEdu;

    @ManyToOne(fetch = FetchType.LAZY)
    private User userSk;

    public SkillsAndExperience(SkillType type, String description, Integer isPublic) {
        this.type = type;
        this.description = description;
        this.isPublic = isPublic;
    }
}
