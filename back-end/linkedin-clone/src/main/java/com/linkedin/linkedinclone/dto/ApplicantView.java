package com.linkedin.linkedinclone.dto;

import com.fasterxml.jackson.annotation.JsonUnwrapped;
import lombok.Value;

import java.util.List;

/** Someone who applied for a job, with the first skills they show to everyone. */
@Value
public class ApplicantView {
    @JsonUnwrapped
    PersonView person;
    List<EntryView> skills;
}
