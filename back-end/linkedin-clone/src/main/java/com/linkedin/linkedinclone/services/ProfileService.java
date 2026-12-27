package com.linkedin.linkedinclone.services;

import com.linkedin.linkedinclone.dto.EntryView;
import com.linkedin.linkedinclone.dto.NewEntry;
import com.linkedin.linkedinclone.dto.ProfileChanges;
import com.linkedin.linkedinclone.exceptions.ApiException;
import com.linkedin.linkedinclone.model.SkillsAndExperience;
import com.linkedin.linkedinclone.model.User;
import com.linkedin.linkedinclone.repositories.SkillsAndExperienceRepository;
import com.linkedin.linkedinclone.repositories.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.function.Consumer;

/** The changes members make to their own profile. */
@Service
@RequiredArgsConstructor
public class ProfileService {

    private final SkillsAndExperienceRepository entryRepository;
    private final UserRepository userRepository;

    @Transactional
    public void change(Long userId, ProfileChanges changes) {
        User user = find(userId);
        set(changes.getCurrentJob(), user::setCurrentJob);
        set(changes.getCurrentCompany(), user::setCurrentCompany);
        set(changes.getCity(), user::setCity);
        set(changes.getWebsite(), user::setWebsite);
        set(changes.getGithub(), user::setGithub);
        set(changes.getTwitter(), user::setTwitter);
    }

    private static void set(String text, Consumer<String> field) {
        if (text != null) {
            field.accept(text.trim());
        }
    }

    @Transactional
    public EntryView add(Long userId, NewEntry details) {
        User user = find(userId);
        SkillsAndExperience entry = new SkillsAndExperience(details.getType(), details.getDescription().trim(), details.getIsPublic());
        switch (details.getType()) {
            case EXPERIENCE:
                entry.setUserExp(user);
                break;
            case EDUCATION:
                entry.setUserEdu(user);
                break;
            default:
                entry.setUserSk(user);
        }
        return EntryView.of(entryRepository.save(entry));
    }

    private User find(Long userId) {
        return userRepository.findById(userId).orElseThrow(() -> ApiException.notFound("This person"));
    }
}
