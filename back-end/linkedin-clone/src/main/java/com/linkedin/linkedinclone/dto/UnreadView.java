package com.linkedin.linkedinclone.dto;

import lombok.Value;

/** The two numbers in the menu. */
@Value
public class UnreadView {
    /** Conversations with something new in them. */
    long messages;
    long notifications;
}
