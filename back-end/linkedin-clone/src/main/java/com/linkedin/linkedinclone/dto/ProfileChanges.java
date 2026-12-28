package com.linkedin.linkedinclone.dto;

import jakarta.validation.constraints.Size;
import lombok.Data;

/** What someone changes about their work, city and links. What is left out stays as it was; an empty text removes it. */
@Data
public class ProfileChanges {

    private static final String TOO_LONG = "Use 255 characters or fewer";

    @Size(max = 255, message = TOO_LONG)
    private String currentJob;

    @Size(max = 255, message = TOO_LONG)
    private String currentCompany;

    @Size(max = 255, message = TOO_LONG)
    private String city;

    @Size(max = 255, message = TOO_LONG)
    private String website;

    @Size(max = 255, message = TOO_LONG)
    private String github;

    @Size(max = 255, message = TOO_LONG)
    private String twitter;
}
