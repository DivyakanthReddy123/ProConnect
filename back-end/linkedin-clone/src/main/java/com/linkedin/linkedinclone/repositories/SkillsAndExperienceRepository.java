package com.linkedin.linkedinclone.repositories;

import com.linkedin.linkedinclone.model.SkillsAndExperience;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface SkillsAndExperienceRepository extends JpaRepository<SkillsAndExperience, Long> {

    /** The jobs, schools and skills on someone's profile, in the order they were added. */
    @Query("select e from SkillsAndExperience e where e.userExp.id = :id or e.userEdu.id = :id or e.userSk.id = :id order by e.id")
    List<SkillsAndExperience> findByOwner(@Param("id") Long id);

    /** Person and skill, in the order they were added. */
    @Query("select e.userSk.id, e.description from SkillsAndExperience e where e.userSk.id in :people order by e.id")
    List<Object[]> findSkills(@Param("people") Collection<Long> people);

    /** The skills these people show to everyone, in the order they were added. */
    @Query("select e from SkillsAndExperience e where e.userSk.id in :people and e.isPublic = 1 order by e.id")
    List<SkillsAndExperience> findPublicSkills(@Param("people") Collection<Long> people);
}
