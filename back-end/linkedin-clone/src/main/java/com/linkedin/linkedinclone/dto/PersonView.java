package com.linkedin.linkedinclone.dto;

import com.linkedin.linkedinclone.model.User;
import lombok.Value;

/** Someone in a list, or next to what they wrote: only what every member may know about another. */
@Value
public class PersonView {
    Long id;
    String name;
    String surname;
    String city;
    String currentJob;
    String currentCompany;
    Ref profilePicture;

    public static PersonView of(User user) {
        return user == null ? null : new PersonView(user.getId(), user.getName(), user.getSurname(), user.getCity(),
                user.getCurrentJob(), user.getCurrentCompany(), Ref.to(user.getProfilePicture()));
    }
}
