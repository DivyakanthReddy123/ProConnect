package com.linkedin.linkedinclone.delivery;

import com.linkedin.linkedinclone.model.User;
import lombok.Value;

/** Where to reach someone. */
@Value
public class Recipient {
    String name;
    String email;
    String phoneNumber;

    public static Recipient of(User user) {
        return new Recipient(user.getName(), user.getUsername(), user.getPhoneNumber());
    }
}
