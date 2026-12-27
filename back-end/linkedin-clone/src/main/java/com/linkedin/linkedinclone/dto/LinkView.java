package com.linkedin.linkedinclone.dto;

import com.linkedin.linkedinclone.model.Connection;
import lombok.Value;

/** A connection between two people, or the request for one. */
@Value
public class LinkView {
    Long id;
    Boolean isAccepted;
    /** Who asked. */
    PersonView userFollowing;
    /** Who was asked. */
    PersonView userFollowed;

    public static LinkView of(Connection link) {
        return new LinkView(link.getId(), link.getIsAccepted(), PersonView.of(link.getUserFollowing()), PersonView.of(link.getUserFollowed()));
    }
}
