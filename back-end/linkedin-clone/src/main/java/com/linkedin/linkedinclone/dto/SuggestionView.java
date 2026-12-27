package com.linkedin.linkedinclone.dto;

import lombok.Value;

/** Someone you may know. */
@Value
public class SuggestionView {
    PersonView user;
    /** How many of your connections know this person. */
    int shared;
}
