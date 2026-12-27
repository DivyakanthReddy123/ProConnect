package com.linkedin.linkedinclone.dto;

import lombok.Value;

/** Points at something by its id, for when the reader has it already or can ask for it. */
@Value
public class Ref {
    Long id;
}
