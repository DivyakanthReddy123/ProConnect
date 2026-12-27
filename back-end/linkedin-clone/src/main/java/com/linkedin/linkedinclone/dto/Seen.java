package com.linkedin.linkedinclone.dto;

import lombok.Data;

import javax.validation.constraints.NotNull;

/** Everything up to and including this message or notification has been on screen. */
@Data
public class Seen {

    @NotNull(message = "Please say what was seen")
    private Long upTo;
}
