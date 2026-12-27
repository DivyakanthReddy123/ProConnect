package com.linkedin.linkedinclone.model;

import com.linkedin.linkedinclone.enumerations.SkillType;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.Enumerated;
import javax.persistence.FetchType;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.ManyToOne;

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
