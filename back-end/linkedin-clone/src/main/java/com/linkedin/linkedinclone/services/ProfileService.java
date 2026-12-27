package com.linkedin.linkedinclone.services;

import com.linkedin.linkedinclone.dto.EntryView;
import com.linkedin.linkedinclone.dto.NewEntry;
import com.linkedin.linkedinclone.dto.ProfileChanges;
import com.linkedin.linkedinclone.dto.Ref;
import com.linkedin.linkedinclone.exceptions.ApiException;
import com.linkedin.linkedinclone.model.SkillsAndExperience;
import com.linkedin.linkedinclone.model.User;
import com.linkedin.linkedinclone.repositories.SkillsAndExperienceRepository;
import com.linkedin.linkedinclone.repositories.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.function.Consumer;

/** The changes members make to their own profile. */
@Service
@RequiredArgsConstructor
public class ProfileService {

    private final SkillsAndExperienceRepository entryRepository;
    private final UserRepository userRepository;
    private final PictureService pictureService;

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

    /** The photo from before goes. */
    @Transactional
    public Ref changePhoto(Long userId, MultipartFile photo) {
        User user = find(userId);
        user.setProfilePicture(pictureService.from(photo));
        // Gives the new photo its id
        userRepository.flush();
        return new Ref(user.getProfilePicture().getId());
    }

    @Transactional
    public void removePhoto(Long userId) {
        find(userId).setProfilePicture(null);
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

    /** A job stays a job: only the words and who can see them change. */
    @Transactional
    public EntryView changeEntry(Long userId, Long entryId, NewEntry details) {
        SkillsAndExperience entry = findEntry(userId, entryId);
        entry.setDescription(details.getDescription().trim());
        entry.setIsPublic(details.getIsPublic());
        return EntryView.of(entry);
    }

    @Transactional
    public void removeEntry(Long userId, Long entryId) {
        entryRepository.delete(findEntry(userId, entryId));
    }

    private SkillsAndExperience findEntry(Long userId, Long entryId) {
        return entryRepository.findOwn(entryId, userId).orElseThrow(() -> ApiException.notFound("This entry"));
    }

    private User find(Long userId) {
        return userRepository.findById(userId).orElseThrow(() -> ApiException.notFound("This person"));
    }
}
