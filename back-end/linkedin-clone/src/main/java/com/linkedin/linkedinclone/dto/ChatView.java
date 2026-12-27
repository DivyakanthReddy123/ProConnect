package com.linkedin.linkedinclone.dto;

import lombok.Value;

import java.util.Date;
import java.util.List;

/** A conversation as one of the two sees it. */
@Value
public class ChatView {
    Long id;
    Date timestamp;
    List<PersonView> users;
    /** The latest messages, in the order they were written. */
    List<MessageView> messages;
    /** The last word is from the other person, and I have not seen it yet. */
    boolean unread;
}
