package com.linkedin.linkedinclone.dto;

import com.linkedin.linkedinclone.model.User;
import lombok.Getter;

/** Someone in a list, or next to what they wrote. */
@Getter
public class PersonView {
    private final Long id;
    private final String name;
    private final String surname;
    private final String city;
    private final String currentJob;
    private final String currentCompany;
    private final Ref profilePicture;

    /** Used by queries that load nothing but this. */
    public PersonView(Long id, String name, String surname, String city, String currentJob, String currentCompany, Long pictureId) {
        this.id = id;
        this.name = name;
        this.surname = surname;
        this.city = city;
        this.currentJob = currentJob;
        this.currentCompany = currentCompany;
        this.profilePicture = pictureId == null ? null : new Ref(pictureId);
    }

    protected PersonView(User user) {
        this(user.getId(), user.getName(), user.getSurname(), user.getCity(), user.getCurrentJob(), user.getCurrentCompany(),
                user.getProfilePicture() == null ? null : user.getProfilePicture().getId());
    }

    public static PersonView of(User user) {
        return user == null ? null : new PersonView(user);
    }
}
